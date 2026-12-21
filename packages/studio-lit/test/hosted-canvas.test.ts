import { readFile } from 'node:fs/promises';
import { describe, expect, it, onTestFinished } from 'vitest';
import { createCoreLayoutBlockDefinitions } from '@kumwe/studio-core';
import type {
  AuthoringSessionSnapshot,
  QualifiedName,
  StudioHostedDeploymentConfiguration,
} from '@kumwe/studio-protocol';
import { defineTestBlock } from '@kumwe/studio-testkit';
import {
  createStudioAuthoringSaveIntent,
  mountStudioHosted,
  type StudioContextualChangeDetail,
} from '../src/index.js';

const sessionFixture = JSON.parse(
  await readFile('schemas/examples/authoring-session.example.json', 'utf8'),
) as AuthoringSessionSnapshot;
const deploymentFixture = JSON.parse(
  await readFile('schemas/examples/studio-deployment.hosted.example.json', 'utf8'),
) as StudioHostedDeploymentConfiguration;

/** A target-owned, Entry-bound text field inside a host-extended section. */
function productFixture(readOnly: boolean) {
  const session = structuredClone(sessionFixture);
  const { target, resourceContext, state } = session;
  const [name] = state.model.fields;
  const [node] = state.blueprint.roots;
  if (!name || !node) throw new Error('The product fixture needs its bound name field.');
  name.authoring = { readOnly };
  const block = defineTestBlock({
    type: 'org.example.catalog/name',
    label: 'Product name',
    propertySchema: { type: 'object', additionalProperties: false, properties: {} },
  });
  block.owner = target.owner;
  block.ports = [
    {
      id: 'value',
      authoring: { control: 'studio.control/multi-line-text' },
      label: name.label,
      multiple: false,
      required: true,
      valueType: 'text',
    },
  ];
  node.type = block.type;
  node.version = block.version;
  target.contributionDependencies = [
    { id: block.type, kind: 'block-definition', required: true, versions: block.version },
  ];
  target.coreLayout = { acceptedChildTypes: [block.type] };
  const [section] = createCoreLayoutBlockDefinitions(target.coreLayout);
  if (!section) throw new Error('Missing section definition.');
  state.blueprint.roots = [
    {
      id: 'product',
      authoring: { mode: 'structural' },
      bindings: {},
      properties: {},
      slots: { content: [node] },
      type: section.type,
      version: section.version,
    },
  ];
  const locks = [section, block].map(({ type, version, revision }) => ({
    type,
    version,
    revision,
  }));
  state.blueprint.dependencyLock.blocks = locks;

  const deployment = structuredClone(deploymentFixture);
  deployment.launch = {
    intent: 'edit',
    initialPresentation: 'inline',
    resourceContext,
    start: { kind: 'existing' },
    targetId: target.id,
  };
  deployment.contributions = { generation: session.contributionGeneration, payloads: [block] };
  deployment.transport.routing = { kind: 'single-endpoint', endpoint: '/authoring' };
  const operations: QualifiedName[] = [
    ...deployment.session.permissions,
    'studio.operation/authoring.plan-save',
    'studio.operation/authoring.save-item',
    'studio.operation/authoring.save-new-type-version',
    'studio.operation/authoring.save-as-new-type',
  ];
  deployment.session.hostCapabilities.ports = [
    { id: 'studio.port/authoring', version: '1.0.0', operations },
  ];
  const { blueprint, model, entry } = state.coordinates;
  deployment.session = {
    ...deployment.session,
    artifacts: { blueprint, model, entry },
    blocks: locks,
    permissions: operations,
    resourceContext,
    sessionId: session.sessionId,
    sessionGeneration: session.sessionGeneration,
  };
  return { deployment, session };
}

async function openProduct(readOnly: boolean) {
  const { deployment, session } = productFixture(readOnly);
  const resolution = {
    availableStarts: ['existing'],
    initialPresentation: 'inline',
    resourceContext: session.resourceContext,
    returnContext: session.presentation.returnContext,
    target: session.target,
  };
  const host = document.createElement('div');
  host.id = 'studio-page';
  document.body.append(host);
  const runtime = await mountStudioHosted(host, deployment, {
    adapter: {
      fetchImplementation: (_url, init) => {
        const operation = new Headers(init?.headers).get('x-studio-operation');
        if (operation === 'authoring/start')
          return Promise.resolve(Response.json({ value: session }));
        if (operation !== 'authoring/resolve-target') throw new Error('Unexpected host operation.');
        return Promise.resolve(Response.json({ value: resolution }));
      },
    },
  });
  onTestFinished(() => {
    runtime.dispose();
    host.remove();
  });
  const { element } = runtime;
  await element.updateComplete;
  const shell = element.blueprintElement;
  if (!shell) throw new Error('Missing hosted Blueprint shell.');
  const renderedName = async () => {
    await element.updateComplete;
    await shell.updateComplete;
    await shell.canvasReady;
    const field = shell.shadowRoot
      ?.querySelector('.local-canvas-host')
      ?.shadowRoot?.querySelector<HTMLElement>(
        '[data-studio-node="node-name"] [data-studio-part="value"]',
      );
    if (!field) throw new Error('Missing projected product name.');
    return field;
  };
  const field = await renderedName();
  expect(field.textContent).toBe('Trail Backpack');
  const changes: StudioContextualChangeDetail[] = [];
  element.addEventListener('studio-contextual-change', (event) => {
    changes.push((event as CustomEvent<StudioContextualChangeDetail>).detail);
  });
  field.click();
  await shell.updateComplete;
  expect(shell.selection).toEqual(['node-name']);
  expect(shell.shadowRoot?.querySelector('.workspace')?.getAttribute('data-panel-view')).toBe(
    'details',
  );
  const input = shell.shadowRoot?.querySelector<HTMLTextAreaElement>(
    'details.inspector-content[open] [data-scalar-key="port:value"] textarea',
  );
  if (!input) throw new Error('Missing product name control.');
  expect(input.value).toBe('Trail Backpack');
  return { element, shell, input, renderedName, session, changes };
}

describe('hosted canvas editing', () => {
  it('labels empty bound fields locally without saving the label as a value', async () => {
    const { element, shell, input, renderedName } = await openProduct(false);
    input.value = '';
    input.dispatchEvent(new Event('input'));
    const empty = await renderedName();
    expect(empty.dataset.studioFieldHint).toBe('Name');
    expect(empty.textContent).toBe('');
    expect(element.snapshot?.state.entry.values.name).toBe('');
    const next = shell.shadowRoot?.querySelector<HTMLTextAreaElement>(
      '[data-scalar-key="port:value"] textarea',
    );
    if (!next) throw new Error('Missing bound control.');
    next.value = 'New product';
    next.dispatchEvent(new Event('input'));
    expect((await renderedName()).textContent).toBe('New product');
    expect((await renderedName()).dataset.studioFieldHint).toBeUndefined();
    expect(shell.shadowRoot?.querySelector('.inspector-selection')?.textContent?.trim()).toBe(
      'Name',
    );
  });

  it('edits the bound Entry and returns to the selected row without changing the reusable layout', async () => {
    const { element, shell, input, renderedName, session, changes } = await openProduct(false);
    expect(input.disabled).toBe(false);
    const edited = 'Daypack\n& rain cover';
    input.value = edited;
    input.dispatchEvent(new Event('input'));
    expect((await renderedName()).textContent).toBe(edited);

    const dynamic = shell.shadowRoot?.querySelector<HTMLButtonElement>('button.inspector-dynamic');
    if (!dynamic) throw new Error('Missing dynamic field shortcut.');
    dynamic.click();
    await shell.updateComplete;
    const binding = shell.shadowRoot?.querySelector<HTMLSelectElement>(
      'details.inspector-advanced[open] select.inspector-binding-field[data-port="value"]',
    );
    expect(binding?.value).toBe(JSON.stringify(['name']));
    for (const section of ['settings', 'content']) {
      const summary = shell.shadowRoot?.querySelector<HTMLElement>(
        `details.inspector-${section} > summary`,
      );
      if (!summary) throw new Error(`Missing ${section} section.`);
      summary.click();
      await shell.updateComplete;
      expect(summary.parentElement?.hasAttribute('open')).toBe(true);
    }
    expect(input.isConnected).toBe(true);
    expect(input.value).toBe(edited);

    const back = shell.shadowRoot?.querySelector<HTMLButtonElement>(
      'aside.inspector button.panel-back',
    );
    if (!back) throw new Error('Missing return to structure.');
    back.click();
    await shell.updateComplete;
    expect(shell.shadowRoot?.querySelector('.workspace')?.getAttribute('data-panel-view')).toBe(
      'structure',
    );
    const selected = shell.shadowRoot?.querySelector<HTMLButtonElement>(
      'button.outline-entry[data-node-id="node-name"]',
    );
    expect(selected?.getAttribute('aria-pressed')).toBe('true');
    expect(selected?.getAttribute('aria-description')).toBe('Uses dynamic content');
    expect(selected?.textContent).not.toContain('Daypack');
    // Reopening the row goes straight to the same bound field without issuing another edit.
    selected?.click();
    await shell.updateComplete;
    await shell.updateComplete;
    expect(shell.shadowRoot?.activeElement).toBe(input);
    expect(input.value).toBe(edited);
    expect(changes).toMatchObject([
      {
        artifact: 'entry',
        command: {
          type: 'studio.command/set-field-value',
          payload: { fieldPath: ['name'], value: edited },
        },
      },
    ]);
    const snapshot = element.snapshot;
    if (!snapshot) throw new Error('Missing edited session.');
    expect(snapshot.state.dirty).toEqual(['entry']);
    expect(snapshot.state.blueprint).toEqual(session.state.blueprint);
    expect(snapshot.state.model).toEqual(session.state.model);
    const intent = createStudioAuthoringSaveIntent('save-item', snapshot);
    expect(intent.expected).toEqual(session.state.coordinates);
    expect(intent.draft).toEqual({
      outcome: 'save-item',
      entry: { ...session.state.entry, values: { name: edited } },
    });
  });

  it('respects a read-only model field even when the Blueprint can be edited', async () => {
    const { element, input, renderedName, session, changes } = await openProduct(true);
    expect(input.disabled).toBe(true);
    input.value = 'Disallowed change';
    input.dispatchEvent(new Event('input'));
    expect((await renderedName()).textContent).toBe('Trail Backpack');
    expect(element.snapshot?.state.entry).toEqual(session.state.entry);
    expect(element.snapshot?.state.blueprint).toEqual(session.state.blueprint);
    expect(element.dirty).toBe(false);
    expect(changes).toEqual([]);
  });
});
