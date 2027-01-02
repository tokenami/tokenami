import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';

test('the built CLI reports the version assigned after the build', (t) => {
  // Keep the copy inside the package so Node can resolve the CLI dependencies.
  const dir = mkdtempSync('.cli-');
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  cpSync('dist', join(dir, 'dist'), { recursive: true });
  cpSync('bin.js', join(dir, 'bin.js'));

  const manifest = JSON.parse(readFileSync('package.json', 'utf8'));
  manifest.version = '1.2.3-canary.42';
  writeFileSync(join(dir, 'package.json'), JSON.stringify(manifest));

  for (const flag of ['--version', '--help']) {
    const output = execFileSync(process.execPath, [join(dir, 'bin.js'), flag], {
      encoding: 'utf8',
    });
    assert.equal(output.split(/\s/)[0], `tokenami/${manifest.version}`, flag);
  }
});
