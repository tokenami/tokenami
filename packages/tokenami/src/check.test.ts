import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it } from 'vitest';

it('reports config and source diagnostics together and succeeds after fixes', ({
  onTestFinished,
}) => {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-check-'));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  const check = () =>
    spawnSync(process.execPath, [resolve('bin.js'), 'check', '--config', 'config.ts'], {
      cwd,
      encoding: 'utf8',
    });

  writeFileSync(join(cwd, 'tsconfig.json'), JSON.stringify({ include: ['*.ts'] }));
  function writeConfig(token: string) {
    writeFileSync(
      join(cwd, 'config.ts'),
      `const createConfig = (config) => config;
       export default () => createConfig({
         include: ['*.ts'],
         theme: { color: { base: 'red', accent: 'var(--color_${token})' } },
         selectors: { hover: '&:hover', focus: '&:focus' },
       })`
    );
  }

  writeConfig('missing');
  writeFileSync(join(cwd, 'a.ts'), "css({ '--hvoer_color': 'red' })");
  writeFileSync(join(cwd, 'b.ts'), "css({ '--focsu_color': 'red' })");

  const result = check();
  expect(result.status).toBe(1);
  expect(result.stdout.match(/color\.missing/g)).toHaveLength(1);
  expect(result.stdout).toContain("Selector 'hvoer'");
  expect(result.stdout).toContain("Selector 'focsu'");

  writeConfig('base');
  writeFileSync(join(cwd, 'a.ts'), "css({ '--hover_color': 'red' })");
  writeFileSync(join(cwd, 'b.ts'), "css({ '--focus_color': 'red' })");
  expect(check().status).toBe(0);
}, 15_000);
