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
    assert.throws(
      wrapper,
      /Pass composed styles directly to includes without wrapping them in a function\./
    );
  } else {
    assert.doesNotThrow(conflict);
    assert.doesNotThrow(wrapper);
  }
}
