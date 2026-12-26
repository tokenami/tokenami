// Run after building @tokenami/node. Optional third argument is a previous build for comparison.
import { setImmediate as yieldTurn } from 'node:timers/promises';
import ts from 'typescript/lib/tsserverlibrary.js';
import { TokenamiDiagnostics } from '../dist/index.js';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const count = Number(process.argv[2] ?? 5000);
const iterations = Number(process.argv[3] ?? 100);
if (!Number.isInteger(count) || count < 4 || !Number.isInteger(iterations) || iterations < 1) {
  throw Error('Expected at least four files and one measured edit');
}
const config = { include: [], theme: {}, selectors: {}, responsive: {} };
let ready = false;
const editor = new TokenamiDiagnostics(config, {
  refreshDiagnostics: () => {
    ready = true;
  },
});
const checks = [
  ['disabled', new TokenamiDiagnostics(config)],
  ['editor', editor],
];
if (process.argv[4]) {
  const previous = await import(pathToFileURL(resolve(process.argv[4])));
  checks.push(['previous', new previous.TokenamiDiagnostics(config)]);
}

const names = Array.from({ length: count }, (_, i) => resolve(`style-${i}.ts`));
function source(i, edit = 0) {
  const styles = Array.from(
    { length: 8 },
    (_, j) =>
      `  { '--{&_>_.item-${i % Math.ceil(count / 2)}-${j}${
        j === 0 && edit % 2 ? 'x' : ''
      }}_color': 'blue', '--{&_svg}_width': 4 },`
  );
  return ts.ScriptSnapshot.fromString(`export const styles = [\n${styles.join('\n')}\n];`);
}
const snapshots = new Map(names.map((name, i) => [name, source(i)]));
const index = Math.ceil(count / 2);
const active = names[index];
let version = 0;
const service = ts.createLanguageService({
  getCompilationSettings: () => ({ noLib: true, types: [], target: ts.ScriptTarget.ESNext }),
  getCurrentDirectory: process.cwd,
  getDefaultLibFileName: ts.getDefaultLibFilePath,
  getScriptFileNames: () => names,
  getScriptVersion: (name) => String(name === active ? version : 0),
  getScriptSnapshot: (name) => snapshots.get(name),
  fileExists: (name) => snapshots.has(name),
  readFile: () => undefined,
});
const samples = new Map();
function measure(label, fn) {
  const start = performance.now();
  const result = fn();
  const elapsed = performance.now() - start;
  if (!version) console.log(label, 'cold ms', elapsed.toFixed(3));
  if (version > 10) {
    if (!samples.has(label)) samples.set(label, []);
    samples.get(label).push(elapsed);
  }
  return result;
}
console.log({ count, iterations, node: process.version, typescript: ts.version });
for (; version <= iterations + 10; version++) {
  snapshots.set(active, source(index, version));
  measure('TypeScript', () => service.getSemanticDiagnostics(active));
  const program = service.getProgram();
  const file = program.getSourceFile(active);
  // Rotate order so each implementation sees the same edits and gets a turn running first.
  for (const [label, check] of checks) {
    const start = performance.now();
    let results = measure(label, () =>
      check.getSemanticDiagnostics(
        file,
        label === 'disabled' ? undefined : program.getSourceFiles()
      )
    );
    if (label === 'editor' && !version) {
      if (results.some((d) => d.code === 100005)) throw Error('Premature warning');
      const turns = [];
      while (!ready) {
        const before = performance.now();
        await yieldTurn();
        turns.push(performance.now() - before);
        if (performance.now() - start > 30000) throw Error('Index did not finish');
      }
      results = editor.getSemanticDiagnostics(file, program.getSourceFiles());
      const total = performance.now() - start;
      turns.sort((a, b) => a - b);
      console.log(
        'editor time to warnings ms',
        total.toFixed(3),
        'turns',
        turns.length,
        'turn p95 / max ms',
        turns[Math.ceil(turns.length * 0.95) - 1].toFixed(3),
        turns.at(-1).toFixed(3)
      );
    }
    // Each object also uses the same project-wide SVG selector.
    const expected = 16 - (version % 2);
    if (
      label !== 'disabled' &&
      label !== 'previous' &&
      results.filter((d) => d.code === 100005).length !== expected
    )
      throw Error('Unexpected warning count');
  }
  if (!version) {
    const cli = new TokenamiDiagnostics(config);
    measure('synchronous project scan', () => {
      for (const diagnostics of cli.getProjectDiagnostics(program.getSourceFiles())) {
        if (diagnostics.some((d) => d.category === ts.DiagnosticCategory.Error))
          throw Error('Unexpected project error');
      }
    });
  }
  checks.push(checks.shift());
}
if (samples.has('previous'))
  samples.set(
    'editor vs previous',
    samples.get('editor').map((time, i) => time - samples.get('previous')[i])
  );
for (const label of ['editor', 'previous']) {
  const times = samples.get(label);
  if (times)
    samples.set(
      label + ' overhead',
      times.map((time, i) => time - samples.get('disabled')[i])
    );
}
for (const [label, times] of samples) {
  times.sort((a, b) => a - b);
  console.log(
    label,
    'median / p95 ms',
    ...[0.5, 0.95].map((q) => times[Math.ceil(times.length * q) - 1].toFixed(3))
  );
}
service.dispose();
