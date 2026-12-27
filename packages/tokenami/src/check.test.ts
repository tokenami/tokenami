import { stripVTControlCharacters } from 'node:util';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, onTestFinished } from 'vitest';

function createProject() {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-check-'));
  onTestFinished(() => rmSync(cwd, { recursive: true, force: true }));
  return cwd;
}

function runCheck(cwd: string, config = 'config.ts') {
  return spawnSync(process.execPath, [resolve('bin.js'), 'check', '--config', config], {
    cwd,
    encoding: 'utf8',
  });
}

function check(token: string, firstSelector: string, secondSelector: string, value = 'red') {
  return checkSources(
    token,
    `css({ '--${firstSelector}_color': '${value}' })`,
    `css({ '--${secondSelector}_color': 'red' })`
  );
}

function checkSources(token: string, first: string, second = '') {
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
       queries: { md: '@media screen' },
       selectors: { hover: '&:hover', focus: '&:focus' },
     })`
  );
  writeFileSync(join(cwd, 'a.ts'), first);
  writeFileSync(join(cwd, 'b.ts'), second);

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

function createProjectWithNestedConfig() {
  const cwd = createProject();
  const configDir = join(cwd, '.tokenami');
  mkdirSync(configDir);
  writeFileSync(
    join(configDir, 'tokenami.config.ts'),
    "export default () => ({ include: ['src/**/*.ts'], theme: {} })"
  );
  mkdirSync(join(cwd, 'src'));
  writeFileSync(join(cwd, 'src/app.ts'), 'export const app = true');

  return { cwd, configDir };
}

it('reports no matching sources when run from the config directory', () => {
  const { configDir } = createProjectWithNestedConfig();
  const nested = runCheck(configDir, 'tokenami.config.ts');
  expect(nested.status).toBe(1);
  expect(nested.stderr).toContain('project root');
  expect(nested.stderr).toContain('include');
  expect(nested.stderr).toContain('exclude');
  expect(nested.stdout).toContain('Checked 0 files. Found 1 error.');
});

it('resolves source patterns from the project root when --config points to a nested file', () => {
  const { cwd } = createProjectWithNestedConfig();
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
  expect(result.stdout).toContain('Name this selector or sort its conditions alphabetically to reduce stylesheet size');
  expect(result.stdout).toContain('Checked 2 files. Found 0 errors.');
  expect(result.status).toBe(0);
});

it('reports matching token warnings without failing the check', () => {
  const result = check('base', 'hover', 'focus');
  expect(result.stdout).toContain("Use 'var(--color_base)' instead of 'red'");
  expect(result.stdout).toContain('Checked 2 files. Found 0 errors.');
  expect(result.status).toBe(0);
});

it('prefers existing named selector errors over repetition warnings', () => {
  const result = check('base', '{&:hover}', '{&:hover}');
  expect(result.status).toBe(1);
  expect(result.stdout.match(/Use the named selector/g)).toHaveLength(2);
  expect(result.stdout).not.toContain('Repeated arbitrary selector');
});

it('avoids duplicate suggestions for out-of-order conditions', () => {
  const result = check('base', '{&:hover:focus}', '{&:hover:focus}');
  expect(result.status).toBe(0);
  expect(result.stdout.match(/sort its conditions/g)).toHaveLength(2);
  expect(result.stdout).not.toContain('Repeated arbitrary selector');
});

it('respects selector precedence even when the value references a missing token', () => {
  const result = checkSources(
    'base',
    `css({ '--{&:hover}_color': 'var(--color_missing)', '--{&:hover:focus}_color': 'var(--color_missing)' })`,
    `css({ '--{&:hover}_color': 'blue', '--{&:hover:focus}_color': 'blue' })`
  );
  expect(result.status).toBe(1);
  expect(result.stdout).toContain('color.missing');
  expect(result.stdout).toContain("Use the named selector 'hover'");
  expect(result.stdout).toContain('sort its conditions');
  expect(result.stdout).not.toContain('Repeated arbitrary selector');
});

it('counts a compose call and all its variants as one site', () => {
  const component = `css.compose({
    '--{&_svg}_color': 'blue',
    variants: { size: {
      sm: { '--{&_svg}_width': '1px' },
      lg: { '--{&_svg}_width': '2px' },
    } },
  })`;
  const single = checkSources('base', component);
  expect(single.status).toBe(0);
  expect(single.stdout).not.toContain('Repeated arbitrary selector');
  const pair = checkSources('base', component, component);
  expect(pair.status).toBe(0);
  expect(pair.stdout.match(/Repeated arbitrary selector/g)).toHaveLength(2);
});

it('warns at every site across files and conditions without failing check', () => {
  const result = checkSources(
    'base',
    `css({ '--{&_>_svg}_color': 'blue' })`,
    `css({ '--md_{&_>_svg}_color': 'blue' }); css({ '--{&_>_svg}_color': 'green' })`
  );
  expect(result.status).toBe(0);
  expect(result.stdout.match(/Repeated arbitrary selector/g)).toHaveLength(3);
  expect(result.stdout).toContain(
    "Repeated arbitrary selector '{&_>_svg}'. Consider a named selector."
  );
  const output = stripVTControlCharacters(result.stdout);
  expect(output).toContain('b.ts:1:7');
  expect(output).toContain('a.ts:1:7');
  expect(output.match(/First used here/g)).toHaveLength(2);
  expect(output.match(/Also used here/g)).toHaveLength(1);
  expect(output).toContain("css({ '--{&_>_svg}_color': 'blue' })");
});

it('counts distinct objects in one file and preserves errors', () => {
  const result = checkSources(
    'base',
    `
    css({ '--{&:focus:hover}_color': 'blue' });
    css({ '--{&:focus:hover}_color': 'var(--color_missing)' });
  `
  );
  expect(result.status).toBe(1);
  expect(result.stdout.match(/Repeated arbitrary selector/g)).toHaveLength(2);
  expect(result.stdout).toContain('color.missing');
  expect(stripVTControlCharacters(result.stdout)).toContain('a.ts:2:11');
});

it('ignores repeated properties at one site, different scopes and suppressed uses', () => {
  const result = checkSources(
    'base',
    `
    css({ '--{&_svg}_color': 'blue', '--{&_svg}_background-color': 'green', '--md_{&_svg}_color': 'blue' });
    css({ '--{&_>_svg}_color': 'blue' });
    // @ts-ignore
    css({ '--{&_svg}_color': 'green' });
  `
  );
  expect(result.status).toBe(0);
  expect(result.stdout).not.toContain('Repeated arbitrary selector');
});

it('excludes ignored selectors from cross-file repeat counts', () => {
  const style = "css({ '--{&_svg}_color': 'blue' })";
  const result = checkSources('base', `// tokenami-ignore-next-line\n${style}`, style);
  expect(result.status).toBe(0);
  expect(result.stdout).not.toContain('Repeated arbitrary selector');
});

it('links only unignored properties when the first property in an object is ignored', () => {
  const result = checkSources(
    'base',
    `css({
  // tokenami-ignore-next-line
  '--{&_svg}_color': 'blue',
  '--{&_svg}_width': '1px',
})`,
    "css({ '--{&_svg}_color': 'blue' })"
  );
  expect(result.status).toBe(0);
  const output = stripVTControlCharacters(result.stdout);
  expect(output.match(/Repeated arbitrary selector/g)).toHaveLength(2);
  expect(output).toContain('a.ts:4:3 - warning');
  expect(output).toContain('b.ts:1:7 - warning');
  expect(output).not.toContain('a.ts:3:3');
});

it('ignores only the next line in config and source files', () => {
  const cwd = createProject();
  writeFileSync(join(cwd, 'tsconfig.json'), JSON.stringify({ include: ['*.ts'] }));
  writeFileSync(
    join(cwd, 'config.ts'),
    `
    const createConfig = (config) => config;
    export default () => createConfig({
      include: ['*.ts'],
      properties: { color: ['color'] },
      theme: { color: {
        // tokenami-ignore-next-line
        accent: 'var(--color_missing)',
      } },
      selectors: { hover: '&:hover' },
    });
  `
  );
  const source = join(cwd, 'a.ts');
  const ignored = `// tokenami-ignore-next-line
css({ '--hvoer_color': 'red' });`;
  writeFileSync(source, ignored);
  const result = runCheck(cwd);
  expect(result.status).toBe(0);
  expect(result.stdout).not.toContain('color.missing');
  expect(result.stdout).not.toContain("Selector 'hvoer'");

  writeFileSync(source, ignored + "\ncss({ '--focsu_color': 'red' });");
  const next = runCheck(cwd);
  expect(next.status).toBe(1);
  expect(next.stdout).toContain("Selector 'focsu'");
});

it('rejects conflicting query and selector definitions in the loaded config', () => {
  const cwd = createProject();
  writeFileSync(
    join(cwd, 'config.ts'),
    `const dark = '@media (prefers-color-scheme: dark)';
     const preset = {
       queries: { dark, print: '@media print' },
       selectors: { dark: [dark, '&'], print: ['@media print', '&'] },
     };
     export default () => ({
       ...preset,
       include: ['app.ts'],
       theme: {},
       selectors: { ...preset.selectors, dark: '.dark &' },
     })`
  );
  writeFileSync(join(cwd, 'app.ts'), "css({ '--dark_color': 'white' })");
  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  expect(result.stdout).toContain("'selectors.dark' and 'queries.dark'");
  expect(result.stdout).toContain('Found 1 error.');
});

it.each(["['background-color']", 'undefined'])('rejects an app alias override of %s', (target) => {
  const cwd = createProject();
  const css = JSON.stringify(resolve('../@tokenami-css/dist/index.cjs'));
  writeFileSync(
    join(cwd, 'design-system.cjs'),
    `const { createConfig } = require(${css});
     exports.aliases = { tone: ['color'] };
     exports.config = () => createConfig({ aliases: exports.aliases, theme: {}, include: [] });`
  );
  writeFileSync(
    join(cwd, 'config.ts'),
    `import { createConfig } from ${css};
     import { config, aliases as dsAliases } from './design-system.cjs';
     const preset = () => createConfig({ aliases: { tone: ['color'] } });
     export const aliases = { ...dsAliases, tone: ${target}, gutter: ['gap'] };
     export default () => createConfig({ ...config(), aliases, include: ['app.ts'] });`
  );
  writeFileSync(join(cwd, 'app.ts'), 'export const app = true');

  const result = runCheck(cwd);
  expect(result.status).toBe(1);
  const output = stripVTControlCharacters(result.stdout);
  expect(output).toContain('config.ts:4:');
  const mapping =
    target === 'undefined' ? 'has an invalid target list' : "maps to 'background-color'";
  expect(output).toContain(`'aliases.tone' ${mapping}`);
  expect(output).toContain("design system maps it to 'color'");
  expect(output).toContain('Checked 1 file. Found 1 error.');
});

it('accepts the immediate design system aliases even when they differ from its base', () => {
  const cwd = createProject();
  const css = JSON.stringify(resolve('../@tokenami-css/dist/index.cjs'));
  writeFileSync(
    join(cwd, 'config.ts'),
    `import { createConfig } from ${css};
     const base = createConfig({ theme: {}, include: ['app.ts'], aliases: { tone: ['color'] } });
     const ds = createConfig({ ...base, aliases: { tone: ['background-color'] } });
     export default () => createConfig({ ...ds });`
  );
  writeFileSync(join(cwd, 'app.ts'), 'export const app = true');
  const result = runCheck(cwd);
  expect(result.status).toBe(0);
  expect(result.stdout).toContain('Checked 1 file. Found 0 errors.');
});
