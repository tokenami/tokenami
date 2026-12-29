import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { expect, it, vi } from 'vitest';

it.each(['ts', 'cjs'])(
  'reloads a linked .%s config dependency in watch mode',
  async (ext) => {
    const root = mkdtempSync(join(tmpdir(), 'tokenami-watch-'));
    const cwd = join(root, 'app');
    const shared = join(root, 'shared');
    const palette = join(shared, `palette.${ext}`);
    const setColor = (color: string) => {
      const prefix = ext === 'ts' ? 'export default' : 'module.exports =';
      writeFileSync(palette, `${prefix} { accent: '${color}' }`);
    };
    const output = join(cwd, 'tokenami.css');
    const config = join(cwd, 'config.ts');
    mkdirSync(join(cwd, 'node_modules'), { recursive: true });
    mkdirSync(shared);
    symlinkSync(shared, join(cwd, 'node_modules/shared'), 'junction');
    writeFileSync(join(shared, 'package.json'), JSON.stringify({ main: `palette.${ext}` }));
    writeFileSync(palette, 'const broken =');
    writeFileSync(join(cwd, 'style.ts'), "const style = { '--color': 'var(--color_accent)' }");
    writeFileSync(
      config,
      `
    import color from 'shared';
    export default () => ({ include: ['style.ts'], output: 'tokenami.css',
      system: {
        themeSelector: () => ':root',
        theme: { color },
      },
    });
  `
    );

    const cli = startWatch(cwd);
    try {
      const checkColor = (value: string) =>
        vi.waitFor(
          () => expect(readFileSync(output, 'utf8')).toContain(`--color_accent: ${value}`),
          {
            timeout: 4000,
          }
        );
      await cli.waitForLog('Failed to load');
      setColor('red');
      await checkColor('red');
      setColor('blue');
      await checkColor('blue');
      setColor('red');
      await checkColor('red');

      const next = join(cwd, 'next.ts');
      writeFileSync(next, 'const broken =');
      writeFileSync(config, readFileSync(config, 'utf8').replace("'shared'", "'./next'"));
      await cli.waitForLog('Failed to load');
      writeFileSync(next, "export default { accent: 'green' }");
      await checkColor('green');
    } finally {
      cli.kill();
      rmSync(root, { recursive: true, force: true });
    }
  },
  20000
);

it('keeps watching source files after incomplete config edits', async () => {
  const cwd = mkdtempSync(join(tmpdir(), 'tokenami-watch-'));
  const config = join(cwd, 'config.ts');
  const source = join(cwd, 'style.ts');
  const output = join(cwd, 'tokenami.css');
  writeFileSync(source, "const style = { '--color': 'var(--color_accent)' }");
  writeFileSync(config, 'const broken =');
  const cli = startWatch(cwd);
  try {
    await cli.waitForLog('Failed to load');
    writeFileSync(config, 'export default () => ({ include: [], system: {} })');
    await cli.waitForLog('Provide a glob pattern');
    writeFileSync(
      config,
      `export default () => ({ include: ['style.ts'], output: 'tokenami.css',
      system: {
        themeSelector: () => ':root',
        theme: { color: { accent: 'red', primary: 'blue' } },
      },
    })`
    );
    const check = (value: string) =>
      vi.waitFor(() => expect(readFileSync(output, 'utf8')).toContain(value), { timeout: 3000 });
    await check('--color_accent: red');
    writeFileSync(config, 'export default () => {}');
    await cli.waitForLog('Failed to load');
    writeFileSync(source, "const style = { '--color': 'var(--color_primary)' }");
    await check('--color_primary: blue');

    writeFileSync(config, "export default () => ({ include: ['style.ts'] })");
    await cli.waitForLog('Failed to load');
    writeFileSync(source, "const style = { '--color': 'var(--color_accent)' }");
    await check('--color_accent: red');
  } finally {
    cli.kill();
    rmSync(cwd, { recursive: true, force: true });
  }
}, 20000);

function startWatch(cwd: string) {
  const cli = spawn(process.execPath, [resolve('bin.js'), '--config', 'config.ts', '--watch'], {
    cwd,
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  let log = '';
  cli.stdout.on('data', (chunk) => (log += chunk));
  return {
    kill: () => cli.kill(),
    async waitForLog(message: string) {
      await vi.waitFor(() => expect(log).toContain(message), { timeout: 10000 });
      log = '';
    },
  };
}
