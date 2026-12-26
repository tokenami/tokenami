import type ts from 'typescript/lib/tsserverlibrary.js';
import { createRequire } from 'node:module';
import * as pathe from 'pathe';
import * as culori from 'culori';
import * as TokenamiConfig from '@tokenami/config';
import * as tokenami from '../utils';
import {
  getReferenceTheme,
  isColorThemeEntry,
  isColorValue,
  replaceCssVarsWithFallback,
} from './common';
import { LanguageServiceLogger } from './logger';
import {
  FILE_NOT_FOUND,
  INVALID_CSS_ARGUMENT,
  INVALID_VALUE,
  MATCHING_SELECTOR,
  SELECTOR_ORDER,
  MATCHING_TOKEN,
} from './error-codes';
import { TokenamiDiagnostics } from './diagnostics';
import { TokenamiCompletions } from './completions';

const FIX_NAMES = new Map([
  [INVALID_VALUE, 'tokenami.correctToken'],
  [MATCHING_TOKEN, 'tokenami.useMatchingToken'],
  [MATCHING_SELECTOR, 'tokenami.useMatchingSelector'],
  [SELECTOR_ORDER, 'tokenami.orderSelector'],
]);

type ModeValues = Record<string, string>;

function missingEnvDiagnostic(file: ts.SourceFile, typescript: typeof ts): ts.Diagnostic {
  const statement = file.statements.find(
    (node) =>
      typescript.isExportAssignment(node) ||
      (typescript.isFunctionDeclaration(node) &&
        typescript.getCombinedModifierFlags(node) & typescript.ModifierFlags.Default)
  );
  const target = statement?.getFirstToken(file) ?? file.getFirstToken();
  return {
    file,
    start: target?.getStart(file) ?? 0,
    length: target?.getWidth(file) ?? 0,
    category: typescript.DiagnosticCategory.Error,
    code: FILE_NOT_FOUND,
    source: 'Tokenami',
    messageText:
      "Missing 'tokenami.env.d.ts'. Restore it alongside this config to enable Tokenami.",
  };
}

/* -------------------------------------------------------------------------------------------------
 * createTSPlugin
 * -----------------------------------------------------------------------------------------------*/

// VS Code asks tsserver for fixable codes before requesting project-specific fixes.
// The registry is internal, so leave diagnostics available if it isn't exposed.
function registerMatchingFixes(typescript: typeof ts) {
  const { codefix } = typescript as typeof ts & {
    codefix?: {
      registerCodeFix?(fix: { errorCodes: number[]; getCodeActions(): ts.CodeFixAction[] }): void;
    };
  };
  const supported = typescript.getSupportedCodeFixes();
  const errorCodes = [...FIX_NAMES.keys()].filter((code) => !supported.includes(String(code)));
  if (errorCodes.length) codefix?.registerCodeFix?.({ errorCodes, getCodeActions: () => [] });
}

const configRequire = createRequire(__filename);

function getConfigDependencies(root: string) {
  const files = new Set<string>([root]);
  for (const path of files) {
    for (const child of configRequire.cache[path]?.children ?? []) {
      if (child.filename && !pathe.normalize(child.filename).includes('/node_modules/')) {
        files.add(child.filename);
      }
    }
  }
  files.delete(root);
  return files;
}

const createTSPlugin = (mod: { typescript: typeof ts }) => ({
  create(info: ts.server.PluginCreateInfo) {
    const logger = new LanguageServiceLogger(info);
    const cwd = info.project.getCurrentDirectory();
    const { sys, FileWatcherEventKind } = mod.typescript;
    const paths = tokenami.getConfigPaths(cwd, info.config.configPath);
    let configPath = paths[0]!;
    const envPath = tokenami.getTypeDefsPath(configPath);
    const missingEnv = {
      getSemanticDiagnostics(fileName: string) {
        const original = info.languageService.getSemanticDiagnostics(fileName);
        if (pathe.normalize(fileName) !== pathe.normalize(configPath)) return original;
        const file = info.languageService.getProgram()?.getSourceFile(fileName);
        return file ? [missingEnvDiagnostic(file, mod.typescript), ...original] : original;
      },
    };

    const dependencies = new Map<string, ts.FileWatcher | undefined>();
    function watchDependencies(files = new Set<string>()) {
      for (const [path, watcher] of dependencies) {
        if (files.has(path)) continue;
        watcher?.close();
        delete configRequire.cache[path];
        dependencies.delete(path);
      }
      for (const path of files) {
        if (dependencies.has(path)) continue;
        dependencies.set(path, sys.watchFile?.(path, () => reload(), 500));
      }
    }

    function loadPlugin() {
      const path = paths.find((file) => sys.fileExists(file));
      if (path) configPath = path;
      if (!path || !sys.fileExists(envPath)) {
        watchDependencies();
        return path ? missingEnv : {};
      }
      // Keep Jiti's module graph so we can track transitive imports across edits.
      const root = configRequire.resolve(configPath);
      delete configRequire.cache[root];
      for (const file of dependencies.keys()) delete configRequire.cache[file];
      const config = tokenami.getConfigAtPath(configPath, { cache: true, trackImports: true });
      watchDependencies(getConfigDependencies(root));
      try {
        updateEnvFile(configPath, sys);
      } catch (e) {
        logger.error(`Error updating typedefs: ${e}`);
      }
      return new TokenamiPlugin(config, { info, logger, configPath, typescript: mod.typescript });
    }

    registerMatchingFixes(mod.typescript);
    let plugin: Partial<TokenamiPlugin> = {};
    function reload(initial = false) {
      try {
        const next = loadPlugin();
        if (plugin instanceof TokenamiPlugin) plugin.dispose();
        plugin = next;
        if (!initial) info.project.refreshDiagnostics();
      } catch (e) {
        logger.error(`Error processing config at ${configPath}: ${e}`);
      }
    }

    const configWatchers = paths.map((path) => sys.watchFile?.(path, () => reload(), 500));
    const envWatcher = sys.watchFile?.(
      envPath,
      (_, event) => {
        if (event !== FileWatcherEventKind.Changed) reload();
      },
      500
    );
    reload(true);
    const proxy = createServiceProxy(info.languageService, () => plugin);
    proxy.dispose = () => {
      if (plugin instanceof TokenamiPlugin) plugin.dispose();
      for (const watcher of configWatchers) watcher?.close();
      envWatcher?.close();
      watchDependencies();
      info.languageService.dispose();
    };
    return proxy;
  },
});

/* -------------------------------------------------------------------------------------------------
 * TokenamiPlugin
 * -----------------------------------------------------------------------------------------------*/

type TokenamiPluginContext = {
  typescript: typeof ts;
  configPath: string;
  info: ts.server.PluginCreateInfo;
  logger: LanguageServiceLogger;
};

class TokenamiPlugin {
  #diagnostics: TokenamiDiagnostics;
  #config: TokenamiConfig.Config;
  #ctx: TokenamiPluginContext;
  #completions: TokenamiCompletions;
  #completionsForPosition: { [entryName: string]: ts.CompletionEntry } | null = null;

  constructor(config: TokenamiConfig.Config, context: TokenamiPluginContext) {
    this.#config = config;
    this.#ctx = context;
    const referenceTheme = getReferenceTheme(config.theme);
    this.#diagnostics = new TokenamiDiagnostics(config, {
      referenceTheme,
      ...context,
      refreshDiagnostics: () => context.info.project.refreshDiagnostics(),
    });
    this.#completions = new TokenamiCompletions(config, referenceTheme, context.typescript);
  }

  dispose() {
    this.#diagnostics.dispose();
  }

  getSemanticDiagnostics(fileName: string) {
    const ts = this.#ctx.typescript;
    const original = this.#ctx.info.languageService.getSemanticDiagnostics(fileName);
    const program = this.#ctx.info.languageService.getProgram();
    const file = program?.getSourceFile(fileName);
    if (!program || !file) return original;
    const diagnostics = this.#diagnostics.getSemanticDiagnostics(file, program.getSourceFiles());

    if (!original.length) return diagnostics;

    // TypeScript can also report TS2590 on the entire call when comparing framework
    // props with the generated styles. Only remove it for a confirmed argument error.
    const calls = new Map<number, number>();
    const errors = original.map((error) => {
      if ((error.code !== 2769 && error.code !== 2345) || error.start == null) return error;
      const node = findNodeAtPosition(ts, file, error.start);
      const call = node && ts.findAncestor(node, ts.isCallExpression);
      if (!call) return error;
      const arg = call.arguments[0];
      if (!arg || arg.getStart(file) !== error.start || arg.getWidth(file) !== error.length) {
        return error;
      }

      const checker = program.getTypeChecker();
      const context = checker.getContextualType(arg);
      if (!context || !this.#hasTokenamiType(context)) return error;
      // A one-off utility returns Tokenami styles. A compose function returns a component.
      const resultStyle = checker.getTypeAtLocation(call).getProperty('style');
      if (!resultStyle) return error;
      const type = checker.getTypeOfSymbolAtLocation(resultStyle, call);
      if ((type.aliasSymbol ?? type.getSymbol())?.getName() !== 'TokenamiCSS') return error;
      const style = ts.isPropertyAccessExpression(arg) && arg.name.text === 'style';
      if (!style && !checker.getTypeAtLocation(arg).getProperty('style')) return error;

      calls.set(call.getStart(file), call.getWidth(file));
      return {
        file,
        start: error.start,
        length: error.length,
        category: ts.DiagnosticCategory.Error,
        code: INVALID_CSS_ARGUMENT,
        messageText:
          'Expected Tokenami properties as the first argument. Pass style overrides last.',
      };
    });
    return [
      ...diagnostics,
      ...errors.filter(
        (error) =>
          error.code !== 2590 ||
          error.start == null ||
          error.length == null ||
          calls.get(error.start) !== error.length
      ),
    ];
  }

  getCodeFixesAtPosition(...args: Parameters<ts.LanguageService['getCodeFixesAtPosition']>) {
    const ts = this.#ctx.typescript;
    const service = this.#ctx.info.languageService;
    const original = service.getCodeFixesAtPosition(...args);
    const [fileName, start, end, codes, , preferences] = args;
    if (!codes.some((code) => FIX_NAMES.has(code))) return original;
    const file = service.getProgram()?.getSourceFile(fileName);
    if (!file) return original;
    const value = findNodeAtPosition(ts, file, start);
    if (!value) return original;
    const isLiteral =
      ts.isStringLiteral(value) || ts.isTemplateLiteralToken(value) || ts.isNumericLiteral(value);
    if (!isLiteral) return original;
    const diagnostic = this.#diagnostics.getTokenFix(value, file, start, end);
    if (!diagnostic?.token || !codes.includes(diagnostic.code)) return original;

    const fixName = FIX_NAMES.get(diagnostic.code);
    if (!fixName) return original;
    const { token } = diagnostic;
    const typo = diagnostic.code === INVALID_VALUE;
    let newText: string;
    if (typo) {
      // The diagnostic covers only the identifier, including inside a var() fallback.
      const identifier = token.match(/^var\((--[\w-]+)\)$/)?.[1];
      if (!identifier) return original;
      newText = identifier;
    } else {
      const quote = ts.isNumericLiteral(value)
        ? preferences?.quotePreference === 'double'
          ? '"'
          : "'"
        : file.text[start];
      if (
        !quote ||
        token.includes(quote) ||
        token.includes('\\') ||
        (quote === '`' && token.includes('${'))
      )
        return original;
      newText = quote + token + quote;
    }
    const edit = { span: { start, length: end - start }, newText };
    return [
      ...original,
      {
        fixName,
        description: `Use '${typo ? newText : token}'`,
        changes: [{ fileName, textChanges: [edit] }],
      },
    ];
  }

  getCompletionsAtPosition(
    fileName: string,
    position: number,
    options?: ts.GetCompletionsAtPositionOptions
  ): ReturnType<ts.LanguageService['getCompletionsAtPosition']> {
    const ts = this.#ctx.typescript;
    const languageService = this.#ctx.info.languageService;
    this.#completionsForPosition = null;
    const original = () => languageService.getCompletionsAtPosition(fileName, position, options);

    const program = languageService.getProgram();
    const sourceFile = program?.getSourceFile(fileName);
    if (!sourceFile) return original();

    const node = findNodeAtPosition(ts, sourceFile, position);
    if (!node) return original();

    if (this.#diagnostics.isConfigFile(sourceFile)) {
      const results = this.#completions.themeValueSearch(node, position);
      if (results) return this.#completionInfo(results);
    }

    const kind = this.#getCompletionKind(node, fileName, position);
    if (!kind) return original();

    const literal = ts.isStringLiteralLike(node) ? node : undefined;
    const span = literal
      ? {
          start: literal.getStart() + 1,
          length: literal.getWidth() - (literal.isUnterminated ? 1 : 2),
        }
      : ts.isIdentifier(node)
      ? { start: node.getStart(), length: node.getWidth() }
      : undefined;

    if (kind === 'property') {
      const results = this.#completions.propertySearch(literal?.text ?? node.getText(), !literal);
      return this.#completionInfo(results, span);
    }

    const result = original();
    const results = this.#completions.valueSearch(result?.entries ?? [], !literal);
    // Preserve TypeScript's own suggestions for non-token unions (e.g. CSS.Properties).
    if (!Object.keys(results).length) return result;
    return this.#completionInfo(results, span);
  }

  #completionInfo(
    results: Record<string, ts.CompletionEntry>,
    optionalReplacementSpan?: ts.TextSpan
  ): ts.CompletionInfo {
    this.#completionsForPosition = results;
    return {
      entries: Object.values(results),
      isGlobalCompletion: false,
      isMemberCompletion: false,
      isNewIdentifierLocation: false,
      optionalReplacementSpan,
    };
  }

  getCompletionEntryDetails(
    fileName: string,
    position: number,
    entryName: string,
    formatOptions: ts.FormatCodeSettings,
    source: string,
    preferences: ts.UserPreferences,
    data: ts.CompletionEntryData
  ) {
    const key = entryName.startsWith('$') && source ? source : entryName;
    const entry = this.#completionsForPosition?.[key];
    const original = entry?.name.startsWith('$')
      ? undefined
      : this.#ctx.info.languageService.getCompletionEntryDetails(
          fileName,
          position,
          entryName,
          formatOptions,
          source,
          preferences,
          data
        );
    if (!entry) return original;

    const selector: string | undefined = (entry as any).details?.selector;
    if (selector) return createEntryDetails(original, entry, selector);

    const themeKey: string | undefined = (entry as any).details?.themeKey;
    const token: string | undefined = (entry as any).details?.token;
    if (!themeKey || !token) return original;

    const tokenValue = TokenamiConfig.tokenValue(themeKey, token);
    const modeValues = tokenami.getThemeValuesByThemeMode(tokenValue, this.#config.theme);
    const themeEntries = Object.entries(modeValues);
    const [mode, firstValue] = themeEntries[0] || [];
    if (!firstValue) return original;

    if (isColorValue(firstValue)) {
      const colorDescription = createColorTokenDescription(modeValues);
      const rgb = convertToRgb(replaceCssVarsWithFallback(firstValue), mode);
      return createEntryDetails(original, entry, `${rgb}\n\n${colorDescription}`);
    } else {
      const description = createTokenDescription(modeValues);
      return createEntryDetails(original, entry, description);
    }
  }

  getQuickInfoAtPosition(fileName: string, position: number) {
    const ts = this.#ctx.typescript;
    const original = this.#ctx.info.languageService.getQuickInfoAtPosition(fileName, position);
    const sourceFile = this.#ctx.info.languageService.getProgram()?.getSourceFile(fileName);

    if (!original || !sourceFile) return;
    const node = findNodeAtPosition(ts, sourceFile, position);
    if (!node || !node.parent || !ts.isPropertyAssignment(node.parent)) return original;

    const property = node.parent;
    const objLit = ts.findAncestor(property, ts.isObjectLiteralExpression);
    if (!objLit || !this.#isTokenamiObject(objLit, fileName)) return original;

    const propertyName = property.name.getText(sourceFile);
    const propertyValue = getExpressionText(ts, property.initializer, sourceFile);
    const tokenProperty = TokenamiConfig.TokenProperty.safeParse(propertyName);
    const tokenValue = TokenamiConfig.TokenValue.safeParse(propertyValue);

    if (!tokenProperty.success || !tokenValue.success) return original;
    const { variants } = TokenamiConfig.getTokenPropertySplit(tokenProperty.output);
    const propertyParts = TokenamiConfig.getTokenPropertyParts(tokenProperty.output, this.#config);
    if (!propertyParts && variants.length) return;

    const modeValues = tokenami.getThemeValuesByThemeMode(tokenValue.output, this.#config.theme);
    const text = isColorThemeEntry(modeValues)
      ? createColorTokenDescription(modeValues)
      : createTokenDescription(modeValues);

    return { ...original, documentation: [{ text, kind: 'markdown' }] };
  }

  #getCompletionKind(node: ts.Node, fileName: string, position: number) {
    const ts = this.#ctx.typescript;
    const objLit = ts.findAncestor(node, ts.isObjectLiteralExpression);
    if (!objLit) {
      return ts.isStringLiteralLike(node) && this.#isTokenValueContext(node) ? 'value' : null;
    }

    const prop = objLit.properties.find((p) => p.getStart() <= position && position <= p.getEnd());
    if (!prop) return null;
    const isTokenami = this.#isTokenamiObject(objLit, fileName);
    if (!ts.isPropertyAssignment(prop) || position < prop.name.end) {
      return isTokenami ? 'property' : null;
    }
    return isTokenami || this.#isTokenValueContext(prop.initializer) ? 'value' : null;
  }

  #isTokenValueContext(node: ts.Expression): boolean {
    const checker = this.#ctx.info.languageService.getProgram()?.getTypeChecker();
    const contextualType = checker?.getContextualType(node);
    if (!contextualType) return false;
    return this.#hasTokenValueType(contextualType);
  }

  #hasTokenValueType(type: ts.Type): boolean {
    if (type.isStringLiteral()) {
      return TokenamiConfig.TokenValue.safeParse(type.value).success;
    }

    if (type.isUnion()) {
      return type.types.some((t) => this.#hasTokenValueType(t));
    }

    return false;
  }

  #isTokenamiObjectCache = TokenamiConfig.createLRUCache();
  #isTokenamiObject(objLit: ts.ObjectLiteralExpression, fileName: string): boolean {
    const sourceFile = this.#ctx.info.languageService.getProgram()?.getSourceFile(fileName);
    if (!sourceFile) return false;

    // get the text before the opening brace (up to 10 characters)
    const startPos = objLit.getStart(sourceFile);
    const textBeforeBrace = sourceFile.text.substring(Math.max(0, startPos - 10), startPos);

    const cacheKey = `${fileName}:${objLit.pos}:${textBeforeBrace}`;
    if (this.#isTokenamiObjectCache.get(cacheKey)) return true;

    const checker = this.#ctx.info.languageService.getProgram()?.getTypeChecker();
    const contextual = checker?.getContextualType(objLit);
    if (!contextual) return false;

    const isTokenami = this.#hasTokenamiType(contextual);
    if (isTokenami) this.#isTokenamiObjectCache.set(cacheKey, true);
    return isTokenami;
  }

  #hasTokenamiType(type: ts.Type): boolean {
    const symbol = type.getSymbol();
    const aliasSymbol = type.aliasSymbol;
    const name = symbol?.getName() || aliasSymbol?.getName();

    if (name?.startsWith('Tokenami')) return true;
    if (type.isUnion() || type.isIntersection()) {
      return type.types.some((t) => this.#hasTokenamiType(t));
    }

    return false;
  }
}

/* -------------------------------------------------------------------------------------------------
 * updateEnvFile
 * -----------------------------------------------------------------------------------------------*/

function updateEnvFile(configPath: string, sys: ts.System) {
  const envPath = tokenami.getTypeDefsPath(configPath);
  const current = sys.readFile(envPath, 'utf-8');
  if (current === undefined) throw new Error('Cannot read tokenami.env.d.ts file');
  const updated = tokenami.generateTypeDefs(configPath);
  if (current !== updated) sys.writeFile(envPath, updated);
}

/* -----------------------------------------------------------------------------------------------
 * findNodeAtPosition
 * ---------------------------------------------------------------------------------------------*/

function findNodeAtPosition(typescript: typeof ts, sourceFile: ts.SourceFile, position: number) {
  function find(node: ts.Node): ts.Node | undefined {
    if (position >= node.getStart(sourceFile) && position < node.getEnd()) {
      return typescript.forEachChild(node, find) || node;
    }
  }
  return find(sourceFile);
}

/* -----------------------------------------------------------------------------------------------
 * getExpressionText
 * ---------------------------------------------------------------------------------------------*/

function getExpressionText(typescript: typeof ts, node: ts.Expression, sourceFile: ts.SourceFile) {
  if (typescript.isStringLiteral(node) || typescript.isNoSubstitutionTemplateLiteral(node))
    return node.text;
  return node.getText(sourceFile);
}

/* ---------------------------------------------------------------------------------------------
 * createEntryDetails
 * -------------------------------------------------------------------------------------------*/

const createEntryDetails = (
  original: ts.CompletionEntryDetails | undefined,
  entryConfig: ts.CompletionEntry,
  documentation: string
) => ({
  ...original,
  ...entryConfig,
  displayParts: original?.displayParts || [],
  documentation: [{ text: documentation, kind: 'markdown' }, ...(original?.documentation ?? [])],
});

/* -------------------------------------------------------------------------------------------------
 * createColorTokenDescription
 * -------------------------------------------------------------------------------------------*/

function createColorTokenDescription(modeValues: ModeValues) {
  const entries = Object.entries(modeValues);
  const rows = entries.map(([mode, value]) => {
    const swatch = createSquare(value, mode);
    return `${swatch}&nbsp;&nbsp;${mode}&nbsp;&nbsp;&nbsp;&nbsp;${value}`;
  });
  return rows.join('\n\n');
}

/* ---------------------------------------------------------------------------------------------
 * createTokenDescription
 * -------------------------------------------------------------------------------------------*/

function createTokenDescription(modeValues: ModeValues) {
  const entries = Object.entries(modeValues);
  return entries.map(([mode, value]) => `${mode}&nbsp;&nbsp;&nbsp;&nbsp;${value}`).join('\n\n');
}

/* ---------------------------------------------------------------------------------------------
 * createSquare
 * -------------------------------------------------------------------------------------------*/

function createSquare(color: string, mode?: string) {
  const fill = convertToRgb(replaceCssVarsWithFallback(color), mode);
  const svg = `<svg width="10" height="10" xmlns="http://www.w3.org/2000/svg"><rect width="10" height="10" x="0" y="0" fill="${fill}" /></svg>`;
  return `![](data:image/svg+xml;base64,${btoa(svg)})`;
}

/* ---------------------------------------------------------------------------------------------
 * convertToRgb
 * -------------------------------------------------------------------------------------------*/

// we have to use RBG for alpha channel support because the vscode suggestion
// widget renderer doesn't support 8-digit hex codes
// https://github.com/microsoft/vscode/blob/9aa46099e12c6b45f41b0451e19389d91990d0ed/src/vs/editor/contrib/suggest/browser/suggestWidgetRenderer.ts#L36

function convertToRgb(fill: string, mode?: string) {
  try {
    const parsed = culori.parse(fill);
    const color = culori.rgb(parsed);
    const modeColor = culori.rgb(mode == 'dark' ? '#000' : '#fff');
    const bgColor = fill === 'transparent' ? undefined : modeColor;

    if (!color) return fill;
    if (!bgColor || parsed?.alpha === undefined || parsed.alpha === 1) {
      return culori.formatRgb(color);
    }

    const alpha = parsed.alpha;
    color.r = color.r * alpha + bgColor.r * (1 - alpha);
    color.g = color.g * alpha + bgColor.g * (1 - alpha);
    color.b = color.b * alpha + bgColor.b * (1 - alpha);
    color.alpha = 1;

    return culori.formatRgb(color);
  } catch {
    return fill;
  }
}

/* ---------------------------------------------------------------------------------------------- */

const createServiceProxy = (
  service: ts.LanguageService,
  getPlugin: () => Partial<TokenamiPlugin>
): ts.LanguageService => {
  const proxy = Object.create(null) as ts.LanguageService;

  for (const key of Object.keys(service) as Array<keyof ts.LanguageService>) {
    const originalMethod = service[key]!;

    proxy[key] = (...args: unknown[]) => {
      const plugin = getPlugin();
      if (key in plugin) {
        return (plugin[key as keyof TokenamiPlugin] as Function).apply(plugin, args);
      }
      // from the ts plugin docs:
      // @ts-expect-error - JS runtime trickery which is tricky to type tersely
      return originalMethod.apply(service, args);
    };
  }

  return proxy;
};

/* ---------------------------------------------------------------------------------------------- */

export { createTSPlugin };
