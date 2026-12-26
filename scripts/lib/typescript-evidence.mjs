import { createHash } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';

export function buildExpectedTypeScriptRuntimeInventory(corpusManifest) {
  if (!Array.isArray(corpusManifest?.groups)) {
    throw new Error('TypeScript runtime inventory requires the canonical corpus manifest.');
  }
  const paths = corpusManifest.groups
    .filter(({ path }) => path !== 'invalid')
    .flatMap((group) => {
      if (
        typeof group?.path !== 'string' ||
        !Array.isArray(group?.files) ||
        group.files.some(({ file }) => typeof file !== 'string')
      ) {
        throw new Error('Canonical corpus manifest contains an invalid inventory group.');
      }
      const directory = group.path === 'fixtures' ? 'schemas/examples' : `schemas/${group.path}`;
      return group.files.map(({ file }) => `${directory}/${file}`);
    });
  paths.push('packages/testkit/corpus-manifest.json', 'studio-release.json');
  paths.sort((left, right) => left.localeCompare(right, 'en'));
  if (new Set(paths).size !== paths.length) {
    throw new Error('Canonical TypeScript runtime inventory contains duplicate paths.');
  }
  return paths;
}

export function inspectTypeScriptRuntimeReport(report, expectedPaths) {
  const expected = [...expectedPaths]
    .sort((left, right) => left.localeCompare(right, 'en'))
    .map((path) => ({ classification: 'assignable', path }));
  if (
    report?.kind !== 'studio-typescript-runtime-round-trip-report' ||
    !isDeepStrictEqual(report.exercisedDocuments, expected) ||
    report.schemaValidatedRoundTrips !== expected.length
  ) {
    return ['runtime report does not match the exact canonical corpus inventory'];
  }
  return [];
}

export function typeScriptRuntimeInventoryChecksum(documents) {
  return `sha256-${createHash('sha256')
    .update(`${JSON.stringify(documents)}\n`)
    .digest('base64')}`;
}
