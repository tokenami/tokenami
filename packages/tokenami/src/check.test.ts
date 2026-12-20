import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

function check(token: string, firstSelector: string, secondSelector: string, value = 'red') {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-check-'));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));

  writeFileSync(
    join(cwd, 'tsconfig.json'),
    JSON.stringify({ compilerOptions: { noLib: true }, include: ['*.ts'] })
  );
  writeFileSync(
    join(cwd, 'config.ts'),
    `const createConfig = (config) => config;
     export default () => createConfig({
       include: ['*.ts'],
       properties: { color: ['color'] },
       theme: { color: { base: 'red', accent: 'var(--color_${token})' } },
       selectors: { hover: '&:hover', focus: '&:focus' },
     })`
  );
  writeFileSync(join(cwd, 'a.ts'), `css({ '--${firstSelector}_color': '${value}' })`);
  writeFileSync(join(cwd, 'b.ts'), `css({ '--${secondSelector}_color': 'red' })`);

  return spawnSync(process.execPath, [resolve('bin.js'), 'check', '--config', 'config.ts'], {
    cwd,
    encoding: 'utf8',
  });
}

it('rejects a misspelled style token without strict mode', () => {
  const result = check('base', 'hover', 'focus', 'var(--color_bsae)');
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Unknown Tokenami token 'color.bsae'");
  expect(result.stdout).toContain("Did you mean 'var(--color_base)'?");
});

it('reports config and source diagnostics together', () => {
  const result = check('missing', 'hvoer', 'focsu');
  expect(result.status).toBe(1);
  expect(result.stdout.match(/color\.missing/g)).toHaveLength(1);
  expect(result.stdout).toContain("Selector 'hvoer'");
  expect(result.stdout).toContain("Selector 'focsu'");
});

it('reports matching token warnings without failing the check', () => {
  const result = check('base', 'hover', 'focus');
  expect(result.stdout).toContain("Use 'var(--color_base)' instead of 'red'");
  expect(result.status).toBe(0);
});
