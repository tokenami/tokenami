import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('allows unverified CSS syntax but fails on invalid dimensions', ({ onTestFinished }) => {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-css-values-'));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'tsconfig.json'), '{"compilerOptions":{"noLib":true}}');
  writeFileSync(join(cwd, 'config.ts'), "export default () => ({ include: ['*.ts'], theme: {} })");
  const check = () =>
    spawnSync(process.execPath, [resolve('bin.js'), 'check', '--config', 'config.ts'], {
      cwd,
      encoding: 'utf8',
    });

  writeFileSync(join(cwd, 'a.ts'), "css({ '--color': 'future-color(1 2 3)' })");
  const warning = check();
  expect(warning.stdout).toContain("Could not verify CSS value 'future-color(1 2 3)'");
  expect(warning.status).toBe(0);

  writeFileSync(join(cwd, 'b.ts'), "css({ '--padding': 'auto' })");
  const mixed = check();
  expect(mixed.stdout).toContain(`Type '"auto"' is not assignable to CSS property 'padding'.`);
  expect(mixed.status).toBe(1);
});
