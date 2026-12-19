import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { createCss, css } from '@tokenami/css';

test('loading the design system after app setup preserves the app aliases', async () => {
  const { aliases } = await import('../dist/tokenami.config.js');
  const app = createCss({ aliases: { ...aliases, ink: ['color'] } });
  const { css: library } = await import('../dist/css.js');
  const expected = app({ '--color': 'red' });
  assert.deepEqual(library({ '--ink': 'red' }), expected);
  assert.deepEqual(app({ '--ink': 'red' }), expected);
});

test('import and require share app aliases and composed components', () => {
  const library = createRequire(import.meta.url)('@tokenami/css');
  const button = library.css.compose({ '--display': 'flex' });
  const app = createCss({ aliases: { tone: ['color'] } });

  assert.equal(library.css, css);
  assert.deepEqual(library.css({ '--tone': 'red' }), app({ '--color': 'red' }));
  assert.deepEqual(app.compose({ includes: [button] })(), button());
});
