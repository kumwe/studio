import assert from 'node:assert/strict';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { it } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';

import { build } from 'vite';

import { compactEditorCatalog } from '../compact-editor-catalog.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const schemas = 'packages/protocol/schemas';
const catalog = 'packages/studio-lit/src/catalogs/en.json';

it('preserves all schema documents, message keys, defaults and host interpolation after bundling', async (t) => {
  const fixture = await mkdtemp(join(tmpdir(), 'studio-catalog-'));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  for (const path of [
    schemas,
    catalog,
    'packages/protocol/src/schemas.ts',
    'packages/studio-lit/src/messages.ts',
  ]) {
    await cp(join(root, path), join(fixture, path), { recursive: true });
  }
  const sample = {
    $ref: '#/$defs/a~1b~0',
    // Include a marker-like value both outside and inside repeated fragments.
    marker: '~!00',
    examples: Array(4).fill('~!00 ~!zz ~A ~a ~0 $& \\ "🔎"'),
    description: '~A~Z~~X~a~z~0~9 “ü” "\\d+" https://schemas.kumwe.org/studio/v1/',
  };
  await writeFile(join(fixture, schemas, 'escape.schema.json'), JSON.stringify(sample));
  const entry = join(fixture, 'entry.js');
  await writeFile(
    entry,
    `
    export {protocolSchemas} from './packages/protocol/src/schemas.ts';
    export {studioMessageCatalog, messageText} from './packages/studio-lit/src/messages.ts';
    export {default as sample} from './packages/protocol/schemas/escape.schema.json';
  `,
  );
  await build({
    root: fixture,
    configFile: false,
    logLevel: 'warn',
    plugins: [compactEditorCatalog(fixture)],
    build: {
      lib: { entry, formats: ['es'], fileName: () => 'check.mjs' },
      minify: true,
      target: 'es2022',
    },
  });

  const actual = await import(pathToFileURL(join(fixture, 'dist/check.mjs')).href);
  assert.deepEqual(actual.sample, sample);
  const documents = (await readdir(join(root, schemas))).filter((file) =>
    file.endsWith('.schema.json'),
  );
  assert.equal(actual.protocolSchemas.length, documents.length);
  for (const file of documents) {
    const expected = JSON.parse(await readFile(join(root, schemas, file), 'utf8'));
    assert.deepEqual(
      actual.protocolSchemas.find((schema) => schema.$id === expected.$id),
      expected,
      file,
    );
  }
  assert.deepEqual(
    actual.studioMessageCatalog,
    JSON.parse(await readFile(join(root, catalog), 'utf8')),
  );
  const key = 'studio.contextual/announce-field-added';
  assert.equal(
    actual.messageText(key, { [key]: { defaultMessage: 'Added {label}' } }, { label: 'Title' }),
    'Added Title',
  );
});

it('assigns the same compact references regardless of schema transform order', async () => {
  const paths = ['blueprint', 'command'].map((name) => join(root, schemas, name + '.schema.json'));
  const sources = await Promise.all(paths.map((path) => readFile(path, 'utf8')));
  const first = compactEditorCatalog(root);
  const second = compactEditorCatalog(root);
  const pack = (plugin, index) => plugin.transform(sources[index], paths[index]).code;
  const normal = [pack(first, 0), pack(first, 1)];
  const reverse = [pack(second, 1), pack(second, 0)];
  assert.deepEqual(normal, reverse.reverse());
  for (const code of normal) assert.match(code, /~![0-9a-z]{2}/u);
});

it('leaves unrelated JSON alone and fails on unsupported catalog changes', () => {
  const plugin = compactEditorCatalog(root);
  assert.equal(plugin.transform('not JSON', join(root, 'host/en.json')), null);
  assert.equal(plugin.transform('not JSON', join(root, schemas, 'manifest.json')), null);
  const source = JSON.stringify({
    messages: { title: { defaultMessage: 'Hello', parameters: [], extra: true } },
  });
  assert.throws(
    () => plugin.transform(source, join(root, catalog)),
    /Unsupported Studio message shape/,
  );
});
