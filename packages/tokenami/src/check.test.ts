import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

function createProject() {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-check-'));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

function runCheck(cwd: string, config = 'config.ts', ...flags: string[]) {
  return spawnSync(process.execPath, [resolve('bin.js'), 'check', '--config', config, ...flags], {
    cwd,
    encoding: 'utf8',
  });
}

function check(token: string, firstSelector: string, secondSelector: string, value = 'red') {
  const cwd = createProject();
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

  return runCheck(cwd);
}

it('checks only Tokenami source files, even when imports and tsconfig include other files', () => {
  const cwd = createProject();
  mkdirSync(join(cwd, 'src'));
  writeFileSync(join(cwd, 'tsconfig.json'), JSON.stringify({ include: ['outside.ts'] }));
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
      include: ['src/**/*'],
      exclude: ['src/ignored.ts'],
      theme: {},
    })`
  );
  writeFileSync(join(cwd, 'src/app.tsx'), "import '../outside'; css({ '--hvoer_color': 'red' })");
  for (const file of ['outside.ts', 'src/ignored.ts', 'src/types.d.ts', 'src/styles.css']) {
    writeFileSync(join(cwd, file), "css({ '--focsu_color': 'red' })");
  }

  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Selector 'hvoer'");
  expect(result.stdout).not.toContain("Selector 'focsu'");
  expect(result.stdout).toContain('Checked 1 file. Found 1 error.');
});

it('skips dependencies matched by broad globs while preserving project exclusions', () => {
  const cwd = createProject();
  writeFileSync(
    join(cwd, 'config.ts'),
    "export default () => ({ include: ['**/*.{js,ts}'], exclude: ['ignored.ts'], theme: {} })"
  );
  for (const dir of ['node_modules/lib', 'packages/ui/node_modules/lib']) {
    mkdirSync(join(cwd, dir), { recursive: true });
    writeFileSync(join(cwd, dir, 'index.js'), "css({ '--hvoer_color': 'red' })");
  }
  writeFileSync(join(cwd, 'ignored.ts'), "css({ '--focsu_color': 'red' })");
  writeFileSync(join(cwd, 'node_modules-helper.ts'), 'export const app = true');

  const result = runCheck(cwd);
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('Checked 1 file. Found 0 errors.');
});

it('reports no source files when only a hoisted dependency matches', () => {
  const root = createProject();
  const cwd = join(root, 'app');
  mkdirSync(cwd);
  mkdirSync(join(root, 'node_modules/lib'), { recursive: true });
  writeFileSync(join(root, 'node_modules/lib/index.js'), 'export const lib = true');
  writeFileSync(
    join(cwd, 'config.ts'),
    "export default () => ({ include: ['../node_modules/lib/*.js'], theme: {} })"
  );

  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('No JS or TS source files checked');
  expect(result.stdout).toContain('Checked 0 files. Found 1 error.');
});

it('resolves source patterns from the working directory even with --config', () => {
  const cwd = createProject();
  const configDir = join(cwd, '.tokenami');
  mkdirSync(configDir);
  writeFileSync(
    join(configDir, 'tokenami.config.ts'),
    "export default () => ({ include: ['src/**/*.ts'], theme: {} })"
  );
  mkdirSync(join(cwd, 'src'));
  writeFileSync(join(cwd, 'src/app.ts'), 'export const app = true');

  const nested = runCheck(configDir, 'tokenami.config.ts');
  expect(nested.status).toBe(1);
  expect(nested.stderr).toContain('project root');
  expect(nested.stderr).toContain('include');
  expect(nested.stderr).toContain('exclude');
  expect(nested.stdout).toContain('Checked 0 files. Found 1 error.');

  const root = runCheck(cwd, '.tokenami/tokenami.config.ts');
  expect(root.status).toBe(0);
  expect(root.stdout).toContain('Checked 1 file. Found 0 errors.');
});

it('reports config errors even when no matched files qualify as sources', () => {
  const cwd = createProject();
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
      include: ['*'],
      exclude: ['ignored.js'],
      theme: { color: { accent: 'var(--color_missing)' } },
    })`
  );
  for (const file of ['ignored.js', 'types.d.ts', 'types.d.cts', 'types.d.mts', 'styles.css']) {
    writeFileSync(join(cwd, file), '/* ignored */');
  }

  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain('color.missing');
  expect(result.stdout).toContain('Checked 0 files. Found 2 errors.');
});

it('checks JavaScript without a tsconfig or jsconfig', () => {
  const cwd = createProject();
  writeFileSync(join(cwd, 'config.ts'), "export default () => ({ include: ['*.js'], theme: {} })");
  writeFileSync(join(cwd, 'app.js'), "css({ '--hvoer_color': 'red', '--focsu_color': 'blue' })");

  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Selector 'hvoer'");
  expect(result.stdout).toContain('Checked 1 file. Found 2 errors.');
});

it('rejects a misspelled style token without strict mode', () => {
  const result = check('base', 'hover', 'focus', 'var(--color_bsae)');
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Unknown theme token 'color.bsae'");
  expect(result.stdout).toContain("Did you mean 'var(--color_base)'?");
});

it('checks static theme references in both branches of a conditional', () => {
  const cwd = createProject();
  writeFileSync(join(cwd, 'config.ts'), "export default () => ({ include: ['*.ts'], theme: {} })");
  writeFileSync(
    join(cwd, 'app.ts'),
    "css({ '--color': active ? 'var(--color_missing)' : `var(--color_${tone}, var(--color_base))` })"
  );

  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  expect(result.stdout.match(/Unknown theme token '[^']+'/g)).toEqual([
    "Unknown theme token 'color.missing'",
    "Unknown theme token 'color.base'",
  ]);
});

it('fails on a private variable inside a fallback', () => {
  const result = check('base', 'hover', 'focus', 'var(--color_base, var(--_accent))');
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Cannot reference private variable '--_accent'.");
});

it('reports config and source diagnostics together', () => {
  const result = check('missing', 'hvoer', 'focsu');
  expect(result.status).toBe(1);
  expect(result.stdout.match(/color\.missing/g)).toHaveLength(1);
  expect(result.stdout).toContain("Selector 'hvoer'");
  expect(result.stdout).toContain("Selector 'focsu'");
  expect(result.stdout).toContain('Checked 2 files. Found 3 errors.');
});

it('requires a named pseudo-class even when its definition adds conditions', () => {
  const cwd = createProject();
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
      include: ['app.ts'], theme: {},
      selectors: { hover: ['@media (pointer: fine)', '&:not(:disabled):hover'] }
    })`
  );
  writeFileSync(join(cwd, 'app.ts'), "css({ '--{&:hover}_color': 'red' })");
  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Use the named selector 'hover' instead.");
});

it('fails when an arbitrary selector matches a named selector', () => {
  const result = check('base', '{&:hover}', 'focus');
  expect(result.stdout).toContain("Use the named selector 'hover' instead.");
  expect(result.stdout).toContain('Checked 2 files. Found 1 error.');
  expect(result.status).toBe(1);
});

it('warns about non-alphabetical conditions when there is no named match', () => {
  const result = check('base', '{&:hover:focus}', '{&:focus:hover}');
  expect(result.stdout).toContain(
    'Name this selector or sort its conditions alphabetically to reduce stylesheet size'
  );
  expect(result.stdout).toContain('Checked 2 files. Found 0 errors.');
  expect(result.status).toBe(0);
});

it('reports matching token warnings without failing the check', () => {
  const result = check('base', 'hover', 'focus');
  expect(result.stdout).toContain("Use 'var(--color_base)' instead of 'red'");
  expect(result.stdout).toContain('Checked 2 files. Found 0 errors.');
  expect(result.status).toBe(0);
});

it('fixes warnings and errors, rechecks the result and preserves source formatting', () => {
  const cwd = createProject();
  const file = join(cwd, 'app.ts');
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
    include: ['app.ts'], properties: { color: ['color'] },
    theme: { color: { base: 'red' } }, selectors: { hover: '&:hover' }
  })`
  );
  const source =
    '\uFEFFcss({ "--{&:hover}_color": "var(--color_basee)" });\r\ncss({ \'--{&:hover:focus}_color\': \'red\' });\r\n';
  writeFileSync(file, source);
  expect(runCheck(cwd).status).toBe(1);
  expect(readFileSync(file, 'utf8')).toBe(source);
  const result = runCheck(cwd, 'config.ts', '--fix');
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('Checked 1 file. Fixed 4 issues. Found 0 errors.');
  const expected =
    '\uFEFFcss({ "--hover_color": "var(--color_base)" });\r\ncss({ \'--{&:focus:hover}_color\': \'var(--color_base)\' });\r\n';
  expect(readFileSync(file, 'utf8')).toBe(expected);
  expect(runCheck(cwd, 'config.ts', '--fix').stdout).toContain('Fixed 0 issues.');
  expect(readFileSync(file, 'utf8')).toBe(expected);
});

it('skips conflicting keys and ambiguous typos, and fails on remaining errors', () => {
  const cwd = createProject();
  const file = join(cwd, 'app.ts');
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
    include: ['app.ts'], theme: { color: { red: 'red', reed: 'green' } },
    selectors: { both: '&:hover:focus' }
  })`
  );
  const source = `css({ '--{&:hover:focus}_color': 'red', "--{&:focus:hover}_color": "blue", '--color': 'var(--color_ree)' })`;
  writeFileSync(file, source);
  const result = runCheck(cwd, 'config.ts', '--fix');
  expect(result.status).toBe(1);
  expect(result.stdout).toContain('Fixed 0 issues. Found 3 errors.');
  expect(readFileSync(file, 'utf8')).toBe(source);
});

it('leaves short scale typos for manual review', () => {
  const cwd = createProject();
  const file = join(cwd, 'app.ts');
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
    include: ['app.ts'], theme: { radii: { s: '1px', m: '2px', l: '3px' } }
  })`
  );
  const source = "css({ '--border-radius': 'var(--radii_xl)' })";
  writeFileSync(file, source);
  const result = runCheck(cwd, 'config.ts', '--fix');
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("Did you mean 'var(--radii_l)'?");
  expect(readFileSync(file, 'utf8')).toBe(source);
});

it('uses named selectors even when other conditions affect the same property', () => {
  const cwd = createProject();
  const file = join(cwd, 'app.ts');
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
    include: ['app.ts'], theme: {}, selectors: { hover: '&:hover' },
    responsive: { md: '@media (min-width: 40rem)' }, aliases: { p: ['padding'] }
  })`
  );
  const source = `css({ '--{&:hover}_color': 'red', '--{&.active:hover}_color': 'blue' });
css({ '--{&:hover}_p': '1px', '--{&.active:hover}_padding-inline-start': '2px' });
css({ '--{&:hover}_color': 'red', '--md_{&.active:hover}_color': 'blue' });`;
  writeFileSync(file, source);
  const result = runCheck(cwd, 'config.ts', '--fix');
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('Fixed 3 issues. Found 0 errors.');
  expect(readFileSync(file, 'utf8')).toBe(source.replaceAll('{&:hover}', 'hover'));
});

it('preserves literal replacement characters and continues after an unsafe file', () => {
  const cwd = createProject();
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
    include: ['*.ts'], theme: { color: { base: 'red' } }
  })`
  );
  const source = "css({ '--color': 'var(--color_basee)' });\n// " + 'a'.repeat(256);
  const unsafe = Buffer.concat([Buffer.from(source), Buffer.from([0xff])]);
  writeFileSync(join(cwd, 'a.ts'), source + '\uFFFD');
  writeFileSync(join(cwd, 'b.ts'), unsafe);
  writeFileSync(join(cwd, 'c.ts'), "css({ '--color': 'var(--color_missing)' })");
  const result = runCheck(cwd, 'config.ts', '--fix');
  expect(result.status).toBe(1);
  expect(readFileSync(join(cwd, 'a.ts'), 'utf8')).toBe(source.replace('basee', 'base') + '\uFFFD');
  expect(readFileSync(join(cwd, 'b.ts'))).toEqual(unsafe);
  expect(result.stderr).toContain('Cannot safely update');
  expect(result.stdout).toContain('color.missing');
  expect(result.stdout).toContain('color.basee');
  expect(result.stdout).toContain('Checked 3 files. Fixed 1 issue. Found 3 errors.');
});

it.each([
  ['numeric steps', "css({ '--color': 'var(--color_blue-50)' })", 'blue-500'],
  ['reserved names', "css({ '--{&:open}_color': 'red' })", "named selector 'open'"],
  [
    'key lookups',
    "const s = { '--{&:hover}_color': 'red' }; s['--{&:hover}_color']",
    "named selector 'hover'",
  ],
])('leaves %s for manual review', (_, source, suggestion) => {
  const cwd = createProject();
  const file = join(cwd, 'app.ts');
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
    include: ['app.ts'], selectors: { open: '&[data-state=open]', hover: '&:hover' },
    theme: { color: { 'blue-100': '#eee', 'blue-500': '#555', 'blue-900': '#111' } }
  })`
  );
  writeFileSync(file, source);
  const result = runCheck(cwd, 'config.ts', '--fix');
  expect(result.status).toBe(1);
  expect(result.stdout).toContain(suggestion);
  expect(readFileSync(file, 'utf8')).toBe(source);
});

it('rejects file arguments before fixing any files', () => {
  const cwd = createProject();
  writeFileSync(
    join(cwd, 'config.ts'),
    `export default () => ({
    include: ['*.ts'], theme: {}, selectors: { hover: '&:hover' }
  })`
  );
  const source = "css({ '--{&:hover}_color': 'red' })";
  const files = ['app.ts', 'other.ts'].map((name) => join(cwd, name));
  for (const file of files) writeFileSync(file, source);
  const result = runCheck(cwd, 'config.ts', '--fix', 'app.ts');
  expect(result.status).toBe(1);
  expect(result.stderr).toContain('does not accept file arguments');
  for (const file of files) expect(readFileSync(file, 'utf8')).toBe(source);
});
