import { dirname, join, resolve } from 'node:path';

// Repeated JSON text in the immutable protocol catalog. The first substitution
// escapes the marker in source values, including JSON Pointer escape sequences.
const phrases = [
  '~',
  '"additionalProperties":false,',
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
const markers = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const dictionaryModule = '\0studio:protocol-dictionary';

/** Compact the built-in data in the browser build only. */
export function compactEditorCatalog(root) {
  if (phrases.length > markers.length) throw new Error('Too many protocol compression phrases.');
  const catalogPath = join(root, 'packages/studio-lit/src/catalogs/en.json');
  const schemasPath = join(root, 'packages/protocol/schemas');
  return {
    name: 'studio-static-editor-catalog',
    enforce: 'pre',
    resolveId(id) {
      return id === dictionaryModule ? id : null;
    },
    load(id) {
      if (id !== dictionaryModule) return null;
      return `const phrases = ${JSON.stringify(phrases)};
        export default function decode(text) {
          return JSON.parse(text.replace(/~([A-Z])/g, (_, code) => phrases['${markers}'.indexOf(code)]));
        }`;
    },
    transform(source, id) {
      const path = resolve(id);
      if (path === catalogPath) return compactMessages(source);
      if (dirname(path) !== schemasPath || !path.endsWith('.schema.json')) return null;

      let packed = JSON.stringify(JSON.parse(source));
      for (const [index, phrase] of phrases.entries()) {
        packed = packed.replaceAll(phrase, '~' + markers[index]);
      }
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
