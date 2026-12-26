import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  buildExpectedTypeScriptRuntimeInventory,
  inspectTypeScriptRuntimeReport,
} from '../lib/typescript-evidence.mjs';

const repositoryRoot = fileURLToPath(new URL('../../', import.meta.url));
const corpusManifest = JSON.parse(
  await readFile(`${repositoryRoot}/packages/testkit/corpus-manifest.json`, 'utf8'),
);
const inventory = buildExpectedTypeScriptRuntimeInventory(corpusManifest);
const depthVectors = [
  'schemas/vectors/schema-profile/json-depth-limit.accepted.json',
  'schemas/vectors/schema-profile/json-depth-limit.rejected.json',
];
const transportMatrixPath = 'schemas/vectors/authoring-http/transport-matrix.json';

test('TypeScript runtime inventory is derived from the exact positive corpus', () => {
  const manifestDocumentCount = corpusManifest.groups
    .filter(({ path }) => path !== 'invalid')
    .reduce((count, { files }) => count + files.length, 0);
  assert.equal(inventory.length, manifestDocumentCount + 2);
  assert.ok(inventory.includes(transportMatrixPath));
  const report = validReport();
  assert.deepEqual(inspectTypeScriptRuntimeReport(report, inventory), []);
  assert.deepEqual(
    report.exercisedDocuments.find(({ path }) => path === transportMatrixPath),
    { classification: 'assignable', path: transportMatrixPath },
  );
  for (const path of depthVectors) {
    assert.deepEqual(
      report.exercisedDocuments.find((item) => item.path === path),
      {
        classification: 'assignable',
        path,
      },
    );
  }
});

test('TypeScript runtime inventory rejects missing, extra, substituted, and misclassified names', () => {
  for (const mutate of [
    (report) => report.exercisedDocuments.pop(),
    (report) =>
      report.exercisedDocuments.push({ classification: 'assignable', path: 'schemas/extra.json' }),
    (report) => {
      report.exercisedDocuments[0].path = 'schemas/substituted.json';
    },
    ...depthVectors.map((path) => (report) => {
      const vector = report.exercisedDocuments.find((item) => item.path === path);
      vector.classification = 'compiler-depth-boundary';
    }),
  ]) {
    const report = validReport();
    mutate(report);
    assert.notDeepEqual(inspectTypeScriptRuntimeReport(report, inventory), []);
  }
});

function validReport() {
  return {
    exercisedDocuments: inventory.map((path) => ({
      classification: 'assignable',
      path,
    })),
    kind: 'studio-typescript-runtime-round-trip-report',
    schemaValidatedRoundTrips: inventory.length,
  };
}
