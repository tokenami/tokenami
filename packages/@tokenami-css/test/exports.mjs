import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { createCss } from '@tokenami/css';

const require = createRequire(import.meta.url);
const development = process.execArgv.includes('--conditions=development');

// Exercise both package entry points through Node's resolver, outside Vitest.
for (const create of [createCss, require('@tokenami/css').createCss]) {
  create({ aliases: undefined });
  const css = create({ aliases: { pad: ['padding'] } });
  const base = css.compose({ '--display': 'block' });
  const conflict = () => create({ aliases: { ink: ['color'] } });
  const wrapper = () => css.compose({ includes: [() => base()] });

  if (development) {
    assert.throws(conflict, /Include both "pad" and "ink" in your aliases\./);
    assert.throws(wrapper, /Composed styles in includes must not be wrapped in a function\./);
  } else {
    assert.doesNotThrow(conflict);
    assert.doesNotThrow(wrapper);
  }
}
