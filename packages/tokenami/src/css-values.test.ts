import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

function check(source: string) {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-css-values-'));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  writeFileSync(join(cwd, 'tsconfig.json'), '{"compilerOptions":{"noLib":true}}');
  writeFileSync(
    join(cwd, 'config.ts'),
    "export default () => ({ include: ['*.ts'], system: { theme: {} } })"
  );
  writeFileSync(join(cwd, 'a.ts'), source);

  return spawnSync(process.execPath, [resolve('bin.js'), 'check', '--config', 'config.ts'], {
    cwd,
    encoding: 'utf8',
  });
}

it('stays silent on uncertain CSS', () => {
  const result = check("css({ '--color': 'future-color(1 2 3)' })");
  expect(result.stdout).not.toContain('future-color');
  expect(result.status).toBe(0);
});

it('fails on invalid padding', () => {
  const result = check("css({ '--padding': 'auto' })");
  expect(result.stdout).toContain(`Type '"auto"' is not assignable to CSS property 'padding'.`);
  expect(result.status).toBe(1);
});
