import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';

// Repeated JSON text in the immutable protocol catalog. The first substitution
// escapes the marker in source values, including JSON Pointer escape sequences.
const phrases = [
  '~',
  // Match whole common references before their shorter prefixes.
  '"contractVersion":{"$ref":"common.schema.json#/$defs/contractVersion"}',
  '"$schema":"https://json-schema.org/draft/2020-12/schema","$id":"https://schemas.kumwe.org/studio/v1/',
  '{"$ref":"common.schema.json#/$defs/qualifiedName"}',
  '{"$ref":"common.schema.json#/$defs/safeJsonMemberName"}',
  '{"$ref":"common.schema.json#/$defs/stableId"}',
  '{"$ref":"common.schema.json#/$defs/messageReference"}',
  '{"$ref":"common.schema.json#/$defs/semanticVersion"}',
  '{"$ref":"common.schema.json#/$defs/localName"}',
  '{"$ref":"common.schema.json#/$defs/revision"}',
  '"contractVersion","kind",',
  '"type":"object","additionalProperties":false,"required":',
  '"additionalProperties":false,',
  '"additionalProperties":',
  '"type":"boolean"',
  '"uniqueItems":true,',
  '"minItems":',
  '"kind":',
  '"pattern":',
  '"maxProperties":',
  '"minLength":',
  '"revision"',
  '"payload"',
  '"version"',
  '"id"',
  '.schema.json","title":"Studio ',
  '"then":',
  '"label"',
  '"sessionGeneration"',
  '"outcome"',
  '"blueprint"',
  '"nodeId"',
  '"extensions"',
  '"content"',
  '"idempotencyKey"',
  '"resourceContext"',
  '"mediaType"',
  '"expectedRevision"',
  '"properties":',
  '"required":',
  '{"type":"string"',
  '"type":"object",',
  '{"$ref":"common.schema.json#/$defs/',
  '{"$ref":"#/$defs/',
  '"maxItems":',
  '"items":',
  '"enum":',
  '"const":',
  '"oneOf":',
  '"allOf":',
  '"description":',
  '"type":"array",',
  '"type":"integer",',
  '"maxLength":',
  '"minimum":',
  '"maximum":',
  '"propertyNames":',
  '"type":',
  '{"$ref":"',
  'https://json-schema.org/draft/2020-12/schema',
  'https://schemas.kumwe.org/studio/v1/',
  '.schema.json#/$defs/',
];
const markers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
const dictionaryModule = '\0studio:protocol-dictionary';

function packSchema(source) {
  let packed = JSON.stringify(JSON.parse(source));
  for (const [index, phrase] of phrases.entries()) {
    packed = packed.replaceAll(phrase, '~' + markers[index]);
  }
  return packed;
}

// Compress recurring field names, enum values and partial references after
// the fixed substitutions. At this point every tilde is followed by a marker,
// so ~! plus two base-36 digits is unambiguous. Decode in reverse order.
const fragment = /[^{}[\],:]{5,}/gu;

function schemaDictionary(directory) {
  // Pre-scan in file order: concurrent Vite transforms must never assign IDs.
  const counts = new Map();
  for (const file of readdirSync(directory).sort()) {
    if (!file.endsWith('.schema.json')) continue;
    const packed = packSchema(readFileSync(join(directory, file), 'utf8'));
    for (const word of packed.match(fragment) ?? []) {
      counts.set(word, (counts.get(word) ?? 0) + 1);
    }
  }
  // Each reference costs four bytes and the table stores one quoted copy.
  return new Map(
    [...counts]
      .filter(([word, count]) => (word.length - 4) * count > word.length + 3)
      .slice(0, 36 ** 2)
      .map(([word], index) => [word, '~!' + index.toString(36).padStart(2, '0')]),
  );
}

/** Compact the built-in data in the browser build only. */
export function compactEditorCatalog(root) {
  if (phrases.length > markers.length) throw new Error('Too many protocol compression phrases.');
  const catalogPath = join(root, 'packages/studio-lit/src/catalogs/en.json');
  const schemasPath = join(root, 'packages/protocol/schemas');
  const words = schemaDictionary(schemasPath);
  return {
    name: 'studio-static-editor-catalog',
    enforce: 'pre',
    resolveId(id) {
      return id === dictionaryModule ? id : null;
    },
    load(id) {
      if (id !== dictionaryModule) return null;
      return `const phrases = ${JSON.stringify(phrases)};
        const words = ${JSON.stringify([...words.keys()])};
        export default function decode(text) {
          return JSON.parse(text
            .replace(/~!([a-z0-9]{2})/g, (_, code) => words[parseInt(code, 36)])
            .replace(/~([A-Za-z0-9])/g, (_, code) => phrases['${markers}'.indexOf(code)]));
        }`;
    },
    transform(source, id) {
      const path = resolve(id);
      if (path === catalogPath) return compactMessages(source);
      if (dirname(path) !== schemasPath || !path.endsWith('.schema.json')) return null;

      const packed = packSchema(source).replace(fragment, (word) => words.get(word) ?? word);
      return {
        moduleType: 'js',
        code: `import decode from ${JSON.stringify(dictionaryModule)};
          export default decode(${JSON.stringify(packed)});`,
      };
    },
  };
}

function compactMessages(source) {
  const { messages, ...metadata } = JSON.parse(source);
  const groups = [];
  for (const [key, entry] of Object.entries(messages)) {
    const { defaultMessage, parameters, ...other } = entry;
    if (
      typeof defaultMessage !== 'string' ||
      !Array.isArray(parameters) ||
      Object.keys(other).length > 0
    ) {
      throw new Error(`Unsupported Studio message shape for ${key}.`);
    }
    const prefix = key.slice(0, key.indexOf('/') + 1);
    if (groups.at(-1)?.[0] !== prefix) groups.push([prefix, []]);
    groups.at(-1)[1].push([key.slice(prefix.length), defaultMessage, ...parameters]);
  }
  return {
    moduleType: 'js',
    code: `const catalog = ${JSON.stringify(metadata)};
      catalog.messages = Object.fromEntries(
        ${JSON.stringify(groups)}.flatMap(([prefix, rows]) =>
          rows.map(([name, defaultMessage, ...parameters]) =>
            [prefix + name, {defaultMessage, parameters}]
          )
        )
      );
      export default catalog;`,
  };
}
