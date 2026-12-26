import assert from 'node:assert/strict';
import ts from 'typescript';

const program = ts.createProgram(['test/compose.ts'], {
  module: ts.ModuleKind.NodeNext,
  strict: true,
  skipLibCheck: true,
  types: [],
});
const diagnostics = ts.getPreEmitDiagnostics(program);
const messages = diagnostics.map((error) =>
  ts.flattenDiagnosticMessageText(error.messageText, '\n')
);

assert.deepEqual(
  diagnostics.map((error) => error.code),
  [2353],
  messages.join('\n')
);
assert.match(messages[0], /'--landscape_co'.*'ComposeInput'/);
