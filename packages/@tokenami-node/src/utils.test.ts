import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, it } from 'vitest';
import { getConfigAtPath } from './utils';

it.each(['config', '() => config'])('loads a default export of %s', (expression) => {
  const dir = mkdtempSync(join(tmpdir(), 'tokenami-'));
  try {
    const path = join(dir, 'tokenami.config.ts');
    writeFileSync(path, `
      export const aliases = { p: ['padding'] };
      const config = { include: [], theme: {}, themeSelector: () => ':root', aliases };
      export default ${expression};
    `);
    expect(getConfigAtPath(path).aliases).toEqual({ p: ['padding'] });
  } finally {
    rmSync(dir, { recursive: true });
  }
});
