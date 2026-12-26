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
    const output = join(cwd, 'public/tokenami.css');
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
    export default () => ({
      include: ['style.ts'], themeSelector: () => ':root', theme: { color }
    });
  `
    );

    const cli = spawn(process.execPath, [resolve('bin.js'), '--config', 'config.ts', '--watch'], {
      cwd,
      stdio: ['ignore', 'pipe', 'ignore'],
    });
    let log = '';
    cli.stdout.on('data', (chunk) => (log += chunk));
    try {
      const checkColor = (value: string) =>
        vi.waitFor(
          () => expect(readFileSync(output, 'utf8')).toContain(`--color_accent: ${value}`),
          {
            timeout: 4000,
          }
        );
      const waitForError = () =>
        vi.waitFor(() => expect(log).toContain('Failed to load'), { timeout: 4000 });
      await waitForError();
      setColor('red');
      await checkColor('red');
      setColor('blue');
      await checkColor('blue');
      setColor('red');
      await checkColor('red');

      log = '';
      const next = join(cwd, 'next.ts');
      writeFileSync(next, 'const broken =');
      writeFileSync(config, readFileSync(config, 'utf8').replace("'shared'", "'./next'"));
      await waitForError();
      writeFileSync(next, "export default { accent: 'green' }");
      await checkColor('green');
    } finally {
      cli.kill();
      rmSync(root, { recursive: true, force: true });
    }
  },
  12000
);
