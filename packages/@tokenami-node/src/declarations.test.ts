import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { describe, expect, it } from 'vitest';
import ts from 'typescript';

const currentDir = dirname(fileURLToPath(import.meta.url));
const packageDir = join(currentDir, '..');

function getTypeDiagnosticsWithConfig(input: string, config: string) {
  const fileName = join(currentDir, '__tokenami-type-test.ts');
  const files = new Map([[fileName, `${config}\n${input}`]]);
  const compilerOptions: ts.CompilerOptions = {
    allowSyntheticDefaultImports: true,
    baseUrl: packageDir,
    esModuleInterop: true,
    lib: ['lib.es2022.d.ts'],
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.NodeJs,
    noEmit: true,
    paths: {
      '@tokenami/config': ['../@tokenami-config/src'],
    },
    skipLibCheck: true,
    strict: true,
    target: ts.ScriptTarget.ES2022,
    // These fixtures do not need the workspace's ambient @types packages or browser globals.
    types: [],
  };
  const host = ts.createCompilerHost(compilerOptions);
  const originalReadFile = host.readFile.bind(host);
  const originalFileExists = host.fileExists.bind(host);

  host.readFile = (name) => files.get(name) ?? originalReadFile(name);
  host.fileExists = (name) => files.has(name) || originalFileExists(name);

  const program = ts.createProgram([fileName], compilerOptions, host);
  const sourceFile = program.getSourceFile(fileName)!;
  const diagnostics = [
    ...program.getSyntacticDiagnostics(sourceFile),
    ...program.getSemanticDiagnostics(sourceFile),
  ];
  return diagnostics.map((diagnostic) =>
    ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n')
  );
}

function getTypeDiagnostics(input: string, config = '') {
  return getTypeDiagnosticsWithConfig(
    input,
    `
      import './declarations';

      declare module './declarations' {
        interface TokenamiConfig {
          ${config}
          system: {
            theme: {
              space: { sm: '4px' };
              color: { accent: '#ff0000' };
            };
            properties: {
              padding: ['space'];
              color: ['color'];
            };
            customProperties: {};
            aliases: {};
          };
        }
      }
    `
  );
}

describe('strict type validation', () => {
  it.each(['', 'strict: false,', 'strict: true,'])(
    'validates custom and experimental properties with config %j',
    (strictConfig) => {
      const diagnostics = getTypeDiagnosticsWithConfig(
        `
          const literals: TokenamiProperties = {
            '--fancy-size': '20px',
            '--hover_fancy-size': '30px',
            '--experimental-size': '40px',
          };
          const tokens: TokenamiProperties = {
            '--fancy-size': 'var(--space_sm)',
            '--hover_fancy-size': 'inherit',
            '--experimental-size': 'var(--space_sm)',
          };
        `,
        `
          import type { TokenamiProperties } from './declarations';
          import { createConfig } from '@tokenami/config';

          const config = createConfig({
            ${strictConfig}
            include: [],
            output: 'tokenami.css',
            system: {
              themeSelector: () => '',
              theme: { space: { sm: '4px' } },
              properties: { 'experimental-size': ['space'] },
              customProperties: { 'fancy-size': ['space'] },
            },
          });
          type Config = typeof config;
          declare module './declarations' {
            interface TokenamiConfig extends Config {}
          }
        `
      );

      const expectedDiagnostics =
        strictConfig === 'strict: true,'
          ? ['20px', '30px', '40px'].map((value): unknown =>
              expect.stringContaining(`Type '"${value}"' is not assignable`)
            )
          : [];
      expect(diagnostics).toEqual(expectedDiagnostics);
    }
  );

  it('treats config as loose by default when strict is not defined', () => {
    const diagnostics = getTypeDiagnostics(`
      import type { TokenamiProperties } from './declarations';

      const styles: TokenamiProperties = {
        '--padding': '20px',
      };
    `);

    expect(diagnostics).toEqual([]);
  });

  it('allows arbitrary CSS property values when strict is false', () => {
    const diagnostics = getTypeDiagnostics(
      `
        import type { TokenamiProperties } from './declarations';

        const styles: TokenamiProperties = {
          '--padding': '20px',
          '--color': 'red',
        };
      `,
      'strict: false;'
    );

    expect(diagnostics).toEqual([]);
  });

  it('rejects CSS property values for configured properties when strict is true', () => {
    const diagnostics = getTypeDiagnostics(
      `
        import type { TokenamiProperties } from './declarations';

        const styles: TokenamiProperties = {
          '--padding': '20px',
        };
      `,
      'strict: true;'
    );

    expect(diagnostics).toEqual([expect.stringContaining('Type \'"20px"\' is not assignable')]);
  });

  it('allows CSS property values for unconfigured properties when strict is true', () => {
    const diagnostics = getTypeDiagnostics(
      `
        import type { TokenamiProperties } from './declarations';

        const styles: TokenamiProperties = {
          '--margin': '20px',
        };
      `,
      'strict: true;'
    );

    expect(diagnostics).toEqual([]);
  });
});

it('infers query names and rejects the removed responsive key', () => {
  const diagnostics = getTypeDiagnosticsWithConfig(
    `
      const config = createConfig({ include: [], output: 'app.css', system: { ...system, queries: { md: '@media screen' } } });
      const md: string = config.system.queries.md;
      // @ts-expect-error Unknown queries must not be inferred.
      config.system.queries.unknown;
      // @ts-expect-error The responsive key was renamed to queries.
      createConfig({ include: [], output: 'app.css', system: { ...system, responsive: { md: '@media print' } } });
    `,
    `import { createConfig } from '@tokenami/config';
     const system = { theme: {}, themeSelector: () => ':root' };`
  );
  expect(diagnostics).toEqual([]);
});

it('reuses and extends the system from another config without its project settings', () => {
  const diagnostics = getTypeDiagnosticsWithConfig(
    `
      const config = createConfig({ include: ['app'], output: 'app.css', system: library.system });
      const accent: string = config.system.theme.color.accent;
      // @ts-expect-error Unknown theme tokens stay unknown.
      config.system.theme.color.missing;
      createConfig({ include: ['app'], output: 'app.css', system: { ...library.system, properties: { color: ['color'] } } });
      // @ts-expect-error Properties must use keys from the theme.
      createConfig({ include: ['app'], output: 'app.css', system: { ...library.system, properties: { color: ['missing'] } } });
      // @ts-expect-error Each project sets its own include.
      createConfig({ output: 'app.css', system: library.system });
      // @ts-expect-error Each project sets its own output.
      createConfig({ include: ['app'], system: library.system });
      // @ts-expect-error Design settings belong in system.
      createConfig({ include: ['app'], output: 'app.css', system: library.system, theme: {} });
    `,
    `import { createConfig } from '@tokenami/config';
     const library = createConfig({
       include: ['src'], output: 'library.css',
       system: { theme: { color: { accent: 'red' } }, themeSelector: () => ':root' },
     });`
  );
  expect(diagnostics).toEqual([]);
});
