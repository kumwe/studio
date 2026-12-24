import { describe, expect, it } from 'vitest';
import {
  STUDIO_CONTRACT_VERSION,
  type BlueprintCommand,
  type BlueprintDocument,
  type BlueprintNode,
  type JsonValue,
  type QualifiedName,
} from '@kumwe/studio-protocol';
import {
  STUDIO_PAGE_TYPOGRAPHY_CAPABILITY,
  STUDIO_SITE_STYLE_CAPABILITY,
  STUDIO_PROTOCOL_MAXIMUM_COMMAND_POLICY_LIMITS,
  StudioSession,
  invertCommand,
  parseStudioTracks,
  type StudioSessionPolicyOptions,
} from '../src/index.js';

const REQUIRED_PERMISSION: QualifiedName = 'studio.permission/edit-protected';

function node(
  id: string,
  options: {
    children?: BlueprintNode[];
    extensions?: Record<QualifiedName, JsonValue>;
    permission?: QualifiedName;
    slots?: Record<string, BlueprintNode[]>;
  } = {},
): BlueprintNode {
  return {
    authoring: {
      mode: 'designer',
      ...(options.permission === undefined ? {} : { requiredPermission: options.permission }),
    },
    bindings: {},
    ...(options.extensions === undefined ? {} : { extensions: options.extensions }),
    id,
    properties: {},
    slots:
      options.slots ??
      (options.children === undefined || options.children.length === 0
        ? {}
        : { main: options.children }),
    type: 'studio.test/section',
    version: '1.0.0',
  };
}

function document(roots: BlueprintNode[]): BlueprintDocument {
  return {
    contractVersion: STUDIO_CONTRACT_VERSION,
    dependencyLock: {
      blocks: [{ revision: 'block-r1', type: 'studio.test/section', version: '1.0.0' }],
      theme: { id: 'studio.test/theme', revision: 'theme-r1', version: '1.0.0' },
    },
    id: 'policy.blueprint',
    kind: 'blueprint',
    label: { defaultMessage: 'Policy Blueprint', key: 'studio.test/policy-blueprint' },
    model: { id: 'studio.test/model', revision: 'model-r1', version: '1.0.0' },
    owner: { id: 'studio.test/suite', version: '1.0.0' },
    revision: 'blueprint-r1',
    roots,
    status: 'draft',
    version: '1.0.0',
  };
}

function session(roots: BlueprintNode[], options: StudioSessionPolicyOptions = {}): StudioSession {
  return new StudioSession({
    ...options,
    document: document(roots),
    mode: 'blueprint',
    sessionGeneration: 'generation-1',
  });
}

function command(type: BlueprintCommand['type'], payload: object): BlueprintCommand {
  return {
    artifactId: 'policy.blueprint',
    baseStateVersion: 0,
    contractVersion: STUDIO_CONTRACT_VERSION,
    id: `commands/${type.slice(type.indexOf('/') + 1)}`,
    kind: 'command',
    payload,
    sessionGeneration: 'generation-1',
    type,
  } as BlueprintCommand;
}

function insert(
  target: BlueprintNode,
  parentNodeId?: string,
  slot?: string,
  position = parentNodeId === undefined ? 1 : 0,
): BlueprintCommand {
  return command('studio.command/insert-node', {
    destination:
      parentNodeId === undefined
        ? { position }
        : { parentNodeId, position, ...(slot === undefined ? {} : { slot }) },
    node: target,
  });
}

function setProperty(nodeId: string, property: string, value: JsonValue): BlueprintCommand {
  return command('studio.command/set-property', { nodeId, property, value });
}

function expectAtomicRejection(
  current: StudioSession,
  rejected: BlueprintCommand,
  code: 'permission-forbidden' | 'resource-limit' | 'unsupported-command',
): void {
  const before = current.document;
  const selection = current.selection;
  expect(() => current.execute(rejected)).toThrow(expect.objectContaining({ code }) as Error);
  expect(current.document).toStrictEqual(before);
  expect(current.selection).toStrictEqual(selection);
  expect(current.stateVersion).toBe(0);
  expect(current.dirty).toBe(false);
  expect(current.canUndo).toBe(false);
  expect(current.canRedo).toBe(false);
}

describe('responsive columns', () => {
  const hostCapabilities = {
    capabilities: [{ id: 'studio.renderer/tracks', version: '1.0.0' } as const],
  };
  const row = { ...node('row'), type: 'studio.core/columns' as const, properties: { columns: 2 } };
  const tracks = { expanded: { widths: [2, 1] }, compact: { widths: [-240, 1], reverse: true } };
  const set = command('studio.command/set-tracks', { nodeId: 'row', tracks });
  it('enforces renderer support, node type and permission on both edit and insertion', () => {
    const legacy = session([row], { hostCapabilities: { capabilities: [] } });
    expectAtomicRejection(legacy, set, 'unsupported-command');
    expectAtomicRejection(legacy, insert({ ...row, id: 'new', tracks }), 'unsupported-command');
    expectAtomicRejection(session([node('row')]), set, 'unsupported-command');
    expectAtomicRejection(
      session(
        [{ ...row, authoring: { mode: 'structural', requiredPermission: REQUIRED_PERMISSION } }],
        { hostCapabilities },
      ),
      set,
      'permission-forbidden',
    );
    const current = session([row], { hostCapabilities });
    expect(current.execute(set).roots[0]?.tracks).toEqual(tracks);
    current.undo();
    expect(current.document.roots[0]?.tracks).toBeUndefined();
    current.redo();
    expect(current.document.roots[0]?.tracks).toEqual(tracks);
  });

  it('rejects unknown views, units, selectors, invalid lengths and unbounded widths', () => {
    for (const widths of [
      [],
      [101],
      [-961],
      [-63],
      [0],
      [1.1],
      ['1fr'],
      Array.from({ length: 13 }, () => 1),
    ])
      expect(() => parseStudioTracks({ medium: { widths } })).toThrow();
    for (const plan of [
      {},
      { print: { widths: [1] } },
      { compact: { widths: [1], reverse: 'yes' } },
      { expanded: { widths: [1], css: '*' } },
    ])
      expect(() => parseStudioTracks(plan)).toThrow();
  });
});

describe('StudioSession local text and motion overrides', () => {
  const motion = { duration: 450, direction: 'left' } as const;
  const typography = { heading: { color: '#00Ac45', font: 'sans' } } as const;
  const setText = command('studio.command/set-typography', { nodeId: 'root', typography });
  const setMotion = command('studio.command/set-motion', { nodeId: 'root', motion });
  const motionFeature = { id: 'studio.renderer/motion', version: '1.0.0' } as const;
  const textFeature = { id: 'studio.renderer/typography', version: '1.0.0' } as const;
  const hostCapabilities = { capabilities: [motionFeature, textFeature] };

  it('negotiates each capability and version separately and respects node permissions', () => {
    const textOnly = session([node('root')], {
      hostCapabilities: { capabilities: [textFeature, { ...motionFeature, version: '2.0.0' }] },
    });
    expectAtomicRejection(textOnly, setMotion, 'unsupported-command');
    expect(textOnly.execute(setText).roots[0]?.typography).toStrictEqual(typography);
    const motionOnly = session([node('root')], {
      hostCapabilities: { capabilities: [motionFeature] },
    });
    expectAtomicRejection(motionOnly, setText, 'unsupported-command');
    expect(motionOnly.execute(setMotion).roots[0]?.motion).toStrictEqual(motion);
    const protectedSession = session([node('root', { permission: REQUIRED_PERMISSION })], {
      hostCapabilities,
    });
    expectAtomicRejection(protectedSession, setText, 'permission-forbidden');
    expectAtomicRejection(protectedSession, setMotion, 'permission-forbidden');
  });

  it('requires site style in addition to local permission for new choices on any path', () => {
    const legacy = [textFeature, STUDIO_PAGE_TYPOGRAPHY_CAPABILITY];
    const linked = {
      heading: { font: 'tertiary', color: 'secondary', decoration: 'line' },
    } as const;
    const edit = command('studio.command/set-typography', { nodeId: 'root', typography: linked });
    const page = command('studio.command/set-page-typography', {
      typography: { body: { font: 'urbanist' } },
    });
    const tree = insert(
      node('new', {
        children: [{ ...node('child'), typography: { body: { decoration: 'bullet' } } }],
      }),
    );
    const batch = command('studio.command/batch', {
      operations: [
        { type: setText.type, payload: setText.payload },
        { type: edit.type, payload: edit.payload },
      ],
    });
    const current = session([node('root')], {
      hostCapabilities: {
        capabilities: [...legacy, { ...STUDIO_SITE_STYLE_CAPABILITY, version: '2.0.0' }],
      },
    });
    for (const attempt of [edit, page, tree, batch]) {
      expectAtomicRejection(current, attempt, 'unsupported-command');
    }
    const siteOnly = session([node('root')], {
      hostCapabilities: { capabilities: [STUDIO_SITE_STYLE_CAPABILITY] },
    });
    expectAtomicRejection(siteOnly, edit, 'unsupported-command');
    expectAtomicRejection(siteOnly, page, 'unsupported-command');
    const supported = session([node('root')], {
      hostCapabilities: { capabilities: [...legacy, STUDIO_SITE_STYLE_CAPABILITY] },
    });
    const before = supported.document;
    expect(supported.execute(batch).roots[0]?.typography).toStrictEqual(linked);
    expect(supported.undo()).toStrictEqual(before);
    expect(supported.redo().roots[0]?.typography).toStrictEqual(linked);
  });

  it('requires a separate page feature and never copies defaults into existing or new nodes', () => {
    const setPage = command('studio.command/set-page-typography', { typography });
    const previousHost = session([node('root')], { hostCapabilities });
    expectAtomicRejection(previousHost, setPage, 'unsupported-command');
    const current = session([{ ...node('root'), typography: { heading: { color: '#FFCC00' } } }], {
      hostCapabilities: { capabilities: [STUDIO_PAGE_TYPOGRAPHY_CAPABILITY] },
    });
    expectAtomicRejection(current, setText, 'unsupported-command');
    const before = current.document;
    const styled = current.execute(setPage);
    expect(styled).toStrictEqual({ ...before, typography });
    expect(current.undo()).toStrictEqual(before);
    expect(current.redo()).toStrictEqual(styled);
    const afterInsert = current.execute({
      ...insert(node('new')),
      baseStateVersion: current.stateVersion,
    });
    expect(afterInsert.roots[1]).not.toHaveProperty('typography');
    expect(afterInsert.typography).toStrictEqual(typography);
    const reset = {
      ...command('studio.command/set-page-typography', {}),
      baseStateVersion: current.stateVersion,
    };
    const inverse = invertCommand(afterInsert, reset, { id: 'commands/restore-page-style' });
    expect(current.execute(reset)).not.toHaveProperty('typography');
    expect(current.execute(inverse)).toStrictEqual(afterInsert);
  });

  it('rejects malformed page defaults even on a blank page', () => {
    const current = session([]);
    expect(() =>
      current.execute(
        command('studio.command/set-page-typography', {
          typography: { body: { font: 'url(image)' } },
        }),
      ),
    ).toThrow(TypeError);
    expect(current.canUndo).toBe(false);
    expect(
      current.execute(command('studio.command/set-page-typography', { typography })).typography,
    ).toStrictEqual(typography);
  });

  it('blocks unsupported styles inside batches and inserted subtrees but preserves existing overrides', () => {
    const current = session([{ ...node('root'), motion }], {
      hostCapabilities: { capabilities: [] },
    });
    expectAtomicRejection(
      current,
      command('studio.command/batch', {
        operations: [
          {
            type: 'studio.command/set-property',
            payload: { nodeId: 'root', property: 'title', value: 'Changed' },
          },
          { type: setText.type, payload: setText.payload },
        ],
      }),
      'unsupported-command',
    );
    expectAtomicRejection(
      current,
      insert(node('new', { children: [{ ...node('child'), motion }] })),
      'unsupported-command',
    );
    expect(current.execute(setProperty('root', 'title', 'Changed')).roots[0]?.motion).toStrictEqual(
      motion,
    );
  });

  it('clears by omission and restores both overrides in one inverse, leaving design and locks untouched', () => {
    const current = session(
      [{ ...node('root'), motion, typography, properties: { design: { animation: 'slide' } } }],
      { hostCapabilities },
    );
    const before = current.document;
    const clear = command('studio.command/batch', {
      operations: [
        { type: setText.type, payload: { nodeId: 'root' } },
        { type: setMotion.type, payload: { nodeId: 'root' } },
      ],
    });
    const inverse = invertCommand(before, clear, { id: 'commands/restore-style' });
    const after = current.execute(clear);
    expect(after.roots[0]).not.toHaveProperty('motion');
    expect(after.roots[0]).not.toHaveProperty('typography');
    expect(after.roots[0]?.properties).toStrictEqual(before.roots[0]?.properties);
    expect(after.dependencyLock).toStrictEqual(before.dependencyLock);
    expect(current.execute(inverse)).toStrictEqual(before);
    expect(current.undo()).toStrictEqual(after);
    expect(current.redo()).toStrictEqual(before);
  });

  it('rejects malformed values before draft state advances', () => {
    const current = session([node('root')], { hostCapabilities });
    expect(() =>
      current.execute(
        command('studio.command/set-typography', {
          nodeId: 'root',
          typography: { body: { color: 'url(image)' } },
        }),
      ),
    ).toThrow(TypeError);
    expect(() =>
      current.execute(
        command('studio.command/set-motion', { nodeId: 'root', motion: { duration: 9000 } }),
      ),
    ).toThrow(RangeError);
    expect(current.stateVersion).toBe(0);
    expect(current.canUndo).toBe(false);
  });
});

describe('StudioSession command resource policy', () => {
  it('rejects a projected node count above maxNodes atomically', () => {
    const current = session([node('root')], { limits: { maxNodes: 1 } });
    current.select(['root']);
    expectAtomicRejection(current, insert(node('second')), 'resource-limit');
  });

  it('rejects a projected nesting depth above maxDepth atomically', () => {
    const current = session([node('root')], { limits: { maxDepth: 1 } });
    current.select(['root']);
    expectAtomicRejection(current, insert(node('child'), 'root', 'main'), 'resource-limit');
  });

  it('rejects a projected slot count above maxSlotsPerNode atomically', () => {
    const current = session([node('root')], { limits: { maxSlotsPerNode: 0 } });
    current.select(['root']);
    expectAtomicRejection(current, insert(node('child'), 'root', 'new-slot'), 'resource-limit');
  });

  it('rejects a projected child count above maxChildrenPerSlot atomically', () => {
    const current = session([node('root', { children: [node('first')] })], {
      limits: { maxChildrenPerSlot: 1 },
    });
    current.select(['root']);
    expectAtomicRejection(current, insert(node('second'), 'root', 'main', 1), 'resource-limit');
  });

  it('rejects a batch above maxCommandBatch atomically', () => {
    const current = session([node('root')], { limits: { maxCommandBatch: 1 } });
    current.select(['root']);
    expectAtomicRejection(
      current,
      command('studio.command/batch', {
        operations: [
          {
            payload: { nodeId: 'root', property: 'title', value: 'First' },
            type: 'studio.command/set-property',
          },
          {
            payload: { nodeId: 'root', property: 'summary', value: 'Second' },
            type: 'studio.command/set-property',
          },
        ],
      }),
      'resource-limit',
    );
  });

  it('rejects projected property storage above maxPropertyBytes atomically', () => {
    const current = session([node('root')], { limits: { maxPropertyBytes: 1 } });
    current.select(['root']);
    expectAtomicRejection(current, setProperty('root', 'title', 'too large'), 'resource-limit');
  });

  it('rejects projected extension storage above maxExtensionBytes atomically', () => {
    const current = session([node('root')], { limits: { maxExtensionBytes: 0 } });
    current.select(['root']);
    expectAtomicRejection(
      current,
      insert(
        node('extended', {
          extensions: { 'studio.test/data': { enabled: true } },
        }),
      ),
      'resource-limit',
    );
  });

  it('rejects a canonical rich-text document above maxRichTextBytes atomically', () => {
    const current = session([node('root')], { limits: { maxRichTextBytes: 20 } });
    current.select(['root']);
    expectAtomicRejection(
      current,
      setProperty('root', 'copy', {
        content: [{ content: [{ text: 'bounded content', type: 'text' }], type: 'paragraph' }],
        type: 'doc',
      }),
      'resource-limit',
    );
  });

  it('rejects canonical rich-text nesting above maxRichTextDepth atomically', () => {
    const current = session([node('root')], { limits: { maxRichTextDepth: 2 } });
    current.select(['root']);
    expectAtomicRejection(
      current,
      setProperty('root', 'copy', {
        content: [{ content: [{ text: 'nested', type: 'text' }], type: 'paragraph' }],
        type: 'doc',
      }),
      'resource-limit',
    );
  });

  it('uses protocol maxima when a direct legacy session omits policy limits', () => {
    const current = session([node('root')]);
    expect(STUDIO_PROTOCOL_MAXIMUM_COMMAND_POLICY_LIMITS).toMatchObject({
      maxDepth: 128,
      maxNodes: 100_000,
      maxRichTextBytes: 10_485_760,
    });
    expect(current.execute(setProperty('root', 'title', 'Allowed')).roots[0]?.properties).toEqual({
      title: 'Allowed',
    });
  });

  it('rejects direct policy values above immutable protocol maxima', () => {
    expect(() =>
      session([node('root')], {
        limits: {
          maxNodes: STUDIO_PROTOCOL_MAXIMUM_COMMAND_POLICY_LIMITS.maxNodes + 1,
        },
      }),
    ).toThrow(RangeError);
  });
});

describe('Blueprint node requiredPermission policy', () => {
  it('rejects direct edits to a protected node and permits the exact permission', () => {
    const protectedNode = node('protected', { permission: REQUIRED_PERMISSION });
    const denied = session([protectedNode]);
    denied.select(['protected']);
    expectAtomicRejection(
      denied,
      setProperty('protected', 'title', 'Denied'),
      'permission-forbidden',
    );

    const allowed = session([protectedNode], { permissions: [REQUIRED_PERMISSION] });
    expect(
      allowed.execute(setProperty('protected', 'title', 'Allowed')).roots[0]?.properties,
    ).toEqual({ title: 'Allowed' });
  });

  it('rejects removal of an ancestor that contains a protected descendant', () => {
    const current = session([
      node('ancestor', {
        children: [node('protected', { permission: REQUIRED_PERMISSION })],
      }),
    ]);
    current.select(['ancestor']);
    expectAtomicRejection(
      current,
      command('studio.command/remove-node', { nodeId: 'ancestor' }),
      'permission-forbidden',
    );
  });

  it('rejects creation of a protected subtree', () => {
    const current = session([node('root')]);
    current.select(['root']);
    expectAtomicRejection(
      current,
      insert(node('protected', { permission: REQUIRED_PERMISSION })),
      'permission-forbidden',
    );
  });

  it('rejects moving a node into a protected destination parent', () => {
    const current = session([
      node('moving'),
      node('protected-parent', {
        permission: REQUIRED_PERMISSION,
        slots: { main: [] },
      }),
    ]);
    current.select(['moving']);
    expectAtomicRejection(
      current,
      command('studio.command/move-node', {
        destination: { parentNodeId: 'protected-parent', position: 0, slot: 'main' },
        nodeId: 'moving',
      }),
      'permission-forbidden',
    );
  });

  it('rejects reordering a collection containing a protected node', () => {
    const current = session([node('open'), node('protected', { permission: REQUIRED_PERMISSION })]);
    current.select(['open']);
    expectAtomicRejection(
      current,
      command('studio.command/reorder-children', {
        order: ['protected', 'open'],
      }),
      'permission-forbidden',
    );
  });
});

it('requires motion 1.1.0 for custom parallax on commands and nested inserts', () => {
  const motion = {
    parallax: {
      opacity: [
        { position: 0, value: 0 },
        { position: 100, value: 100 },
      ],
    },
  };
  const edit = command('studio.command/set-motion', { nodeId: 'root', motion });
  const editor = (version: string) =>
    session([node('root')], {
      hostCapabilities: { capabilities: [{ id: 'studio.renderer/motion', version }] },
    });
  expectAtomicRejection(editor('1.0.0'), edit, 'unsupported-command');
  expectAtomicRejection(
    editor('1.0.0'),
    insert(node('parent', { children: [{ ...node('child'), motion }] })),
    'unsupported-command',
  );
  expect(editor('1.1.0').execute(edit).roots[0]?.motion).toEqual(motion);
});
