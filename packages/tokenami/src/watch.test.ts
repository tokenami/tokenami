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
    mkdirSync(join(cwd, 'node_modules'), { recursive: true });
    mkdirSync(shared);
    symlinkSync(shared, join(cwd, 'node_modules/shared'), 'junction');
    writeFileSync(join(shared, 'package.json'), JSON.stringify({ main: `palette.${ext}` }));
    setColor('red');
    writeFileSync(join(cwd, 'style.ts'), "const style = { '--color': 'var(--color_accent)' }");
    writeFileSync(
      join(cwd, 'config.ts'),
      `
    import color from 'shared';
    export default () => ({
      include: ['style.ts'], themeSelector: () => ':root', theme: { color }
    });
  `
    );

    const cli = spawn(process.execPath, [resolve('bin.js'), '--config', 'config.ts', '--watch'], {
      cwd,
      stdio: 'ignore',
    });
    try {
      const checkColor = (value: string) =>
        vi.waitFor(
          () => expect(readFileSync(output, 'utf8')).toContain(`--color_accent: ${value}`),
          {
            timeout: 4000,
          }
        );
      await checkColor('red');
      setColor('blue');
      await checkColor('blue');
      setColor('red');
      await checkColor('red');
    } finally {
      cli.kill();
      rmSync(root, { recursive: true, force: true });
    }
  },
  12000
);
