import assert from 'node:assert/strict';
import { it } from 'node:test';
import { parseSync, Visitor } from 'vite';
import { compactEditorTemplates } from '../studio-browser-artifacts.mjs';

const imports = "import { html, css, svg } from 'lit';\n";

it('compacts static editor indentation without touching nested expressions or losing separators', () => {
  const expression = '${html`<strong>\n    ${text}\n    </strong>`}';
  const source = [
    imports,
    'const text: string = `Å 📝\n     Content`;',
    'const label = html`<button\n      type="button"\n    >\n  ',
    expression,
    '\n  <span>${text}</span></button>`;',
    'const icon = svg`<svg\n    viewBox="0 0 24 24"></svg>`;',
  ].join('');
  const expected = [
    imports,
    'const text: string = `Å 📝\n     Content`;',
    'const label = html`<button type="button" > ',
    '${html`<strong> ${text} </strong>`} <span>${text}</span></button>`;',
    'const icon = svg`<svg viewBox="0 0 24 24"></svg>`;',
  ].join('');
  assert.equal(compactEditorTemplates(source, 'test.ts'), expected);
});

it('skips whitespace-sensitive text, unknown tags and CSS property interpolations', () => {
  const source = [
    imports,
    'const pre = html`<pre>\n   line</pre>`;',
    'const content = html`<textarea>\n   text</textarea>`;',
    'const title = html`<div title="Line ${number}\n  next"></div>`;',
    'const style = css`a { color: ${color} }`;',
    'const output = custom`<div>\n     text</div>`;',
  ].join('');
  assert.equal(compactEditorTemplates(source, 'test.ts'), null);
  assert.equal(
    compactEditorTemplates("import { html } from './other.js'; html`<i>\n    X</i>`;", 'test.ts'),
    null,
  );
});

it('minifies whole Lit stylesheets on both sides of composed styles and preserves CSS escapes', () => {
  const source =
    imports +
    'const styles = css`[data-part="property:tone"] { padding: 0px; }\n  ${baseStyles}\n  .next { margin: 0px; }`;';
  const compact = compactEditorTemplates(source, 'test.ts');
  const { program, errors } = parseSync('test.ts', compact);
  assert.deepEqual(errors, []);
  const pieces = [];
  new Visitor({
    TaggedTemplateExpression({ quasi }) {
      assert.equal(quasi.expressions[0].name, 'baseStyles');
      pieces.push(...quasi.quasis.map((q) => q.value.cooked));
    },
  }).visit(program);
  assert.deepEqual(pieces, ['[data-part=property\\:tone]{padding:0}', '.next{margin:0}']);
});
