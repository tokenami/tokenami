import ts from 'typescript/lib/tsserverlibrary.js';
import * as TokenamiConfig from '@tokenami/config';
import * as pathe from 'pathe';
import { lexer } from 'css-tree';
import {
  type TokenamiDiagnostic,
  getPropertyName,
  getReferenceTheme,
  isTokenPropertyAssignment,
  mayContainTokenProperty,
} from './common';
import * as tokenami from '../utils';
import {
  createTokenReferenceValidator,
  getPrivateVariableError,
  visitVariableReferences,
} from './token-references';
import { ComposeMatcher, getLiteralValue } from '../compose-matcher';
import * as ERROR_CODES from './error-codes';
import { createSelectorScan, type RecordSelector, RepeatedSelectors } from './repeated-selector';
import { createSelectorMatcher } from './matching-selector';
import { createTokenMatcher } from './matching-token';
import { Logger } from './logger';
import { supportedProperties } from '../supports';

/* -------------------------------------------------------------------------------------------------
 * TokenamiDiagnostics
 * -----------------------------------------------------------------------------------------------*/

class TokenamiDiagnostics {
  #ts: typeof ts;
  #config: TokenamiConfig.Config;
  #repeated: RepeatedSelectors;
  #compose: ComposeMatcher;
  #selectorMatcher: ReturnType<typeof createSelectorMatcher>;
  #matchToken: ReturnType<typeof createTokenMatcher>;
  #configPath?: string;
  #validateReferences: ReturnType<typeof createTokenReferenceValidator>;
  #configDiagnostics: ConfigDiagnostic[];

  constructor(config: TokenamiConfig.Config, context: TokenamiDiagnosticContext = {}) {
    this.#ts = context.typescript ?? ts;
    this.#config = config;
    this.#selectorMatcher = createSelectorMatcher(config, this.#ts);
    this.#matchToken = createTokenMatcher(config, this.#ts);
    this.#configPath = context.configPath;
    const theme = context.referenceTheme ?? getReferenceTheme(config.system.theme);
    this.#validateReferences = createTokenReferenceValidator(config, theme, this.#ts);
    this.#configDiagnostics = getConfigDiagnostics(config, theme);
    this.#compose = new ComposeMatcher(
      config.composeFunctions,
      (index, messageText) => {
        const functionIndex = String(index);
        this.#configDiagnostics.push({
          path: ['composeFunctions', functionIndex],
          code: ERROR_CODES.INVALID_VALUE,
          messageText,
        });
      },
      this.#ts
    );
    this.#repeated = new RepeatedSelectors(
      this.#ts,
      config,
      this.#compose,
      this.#selectorMatcher.suggestion,
      (node, file) => {
        if (this.isConfigFile(file)) return true;
        if (this.#shouldSuppressDiagnosticForNode(node, file)) return true;
        const start = node.getStart(file);
        return isIgnoredLine(file, start);
      },
      context.refreshDiagnostics,
      context.matchesSource
    );
    context.logger?.log('Setting up diagnostics');
  }

  isConfigFile(sourceFile: Pick<ts.SourceFile, 'fileName'>) {
    return (
      !!this.#configPath &&
      pathe.normalize(sourceFile.fileName) === pathe.normalize(this.#configPath)
    );
  }

  dispose() {
    this.#repeated.dispose();
  }

  *getProjectDiagnostics(files: Iterable<ts.SourceFile>) {
    const scan = createSelectorScan(this.#ts);
    for (const file of files) {
      yield this.#fileDiagnostics(file, scan);
    }
  }

  getSemanticDiagnostics(sourceFile: ts.SourceFile, files?: readonly ts.SourceFile[]) {
    const diagnostics = this.#fileDiagnostics(sourceFile);
    if (!files) return diagnostics;
    const repeatedWarnings = this.#repeated.getWarnings(sourceFile, files);
    diagnostics.push(...repeatedWarnings);
    return diagnostics;
  }

  #fileDiagnostics(sourceFile: ts.SourceFile, scan?: ReturnType<typeof createSelectorScan>) {
    const diagnostics: TokenamiDiagnostic[] = this.#validateConfig(sourceFile);
    const collector = scan && this.#repeated.createCollector(sourceFile);
    const visit = (node: ts.Node) => {
      const nodeDiagnostics = this.#processNode(node, sourceFile, collector?.record);
      if (nodeDiagnostics) diagnostics.push(...nodeDiagnostics);
      this.#ts.forEachChild(node, visit);
    };
    if (mayContainTokenProperty(sourceFile.text) || this.#compose.mayContainCall(sourceFile.text)) {
      this.#ts.forEachChild(sourceFile, visit);
    }
    const reported = diagnostics.filter(
      ({ start }) => start == null || !isIgnoredLine(sourceFile, start)
    );
    if (scan && collector?.sites.length) scan(collector.sites, reported);
    return reported;
  }

  #validateConfig(sourceFile: ts.SourceFile): ts.Diagnostic[] {
    if (!this.#configDiagnostics.length) return [];
    if (this.#configPath && !this.isConfigFile(sourceFile)) return [];

    const config = getCreateConfigObject(this.#ts, sourceFile);
    if (!config && !this.#configPath) return [];

    const initializers = config && getConfigInitializerMap(this.#ts, config);
    return this.#configDiagnostics.map((diagnostic) => {
      const pathKey = getConfigPathLabel(diagnostic.path);
      const alternate = diagnostic.alternatePath && getConfigPathLabel(diagnostic.alternatePath);
      const initializer =
        initializers?.get(pathKey) ??
        (alternate ? initializers?.get(alternate) : undefined) ??
        config ??
        sourceFile.getFirstToken() ??
        sourceFile;

      return {
        file: sourceFile,
        start: initializer.getStart(sourceFile),
        length: initializer.getWidth(sourceFile),
        messageText: diagnostic.messageText,
        category: this.#ts.DiagnosticCategory.Error,
        code: diagnostic.code,
      };
    });
  }

  getFixableDiagnostic(value: ts.Node, file: ts.SourceFile, start: number, end: number) {
    const node = this.#ts.findAncestor(value, this.#ts.isPropertyAssignment);
    if (!node) return;
    return this.#processNode(node, file)?.find((diagnostic) => {
      const matchesRange = diagnostic.start === start && diagnostic.length === end - start;
      return matchesRange && diagnostic.fix;
    });
  }

  #processNode(
    node: ts.Node,
    sourceFile: ts.SourceFile,
    record?: RecordSelector
  ): TokenamiDiagnostic[] | undefined {
    const styles = this.#compose.getStyles(node);
    if (styles) {
      if (this.#shouldSuppressDiagnosticForNode(node, sourceFile)) return;
      return this.#validateComposeConfig(styles, sourceFile);
    }

    if (!isTokenPropertyAssignment(this.#ts, node)) return;

    const property = TokenamiConfig.TokenProperty.safeParse(node.name.text);
    if (!property.success || this.#shouldSuppressDiagnosticForNode(node, sourceFile)) return;
    const parts = TokenamiConfig.getTokenPropertyParts(property.output, this.#config);
    if (!parts) return this.#validateSelector(property.output, node, sourceFile);

    // Check for a more specific selector suggestion even if a value error wins below.
    const selector = this.#selectorMatcher.diagnose(parts, node, sourceFile);
    if (!selector && record) {
      const arbitrary = TokenamiConfig.getArbitrarySelector(parts.selector);
      if (arbitrary) record(node, arbitrary);
    }
    const { alias } = parts;
    const referenceErrors = this.#validateReferences(alias, node.initializer, sourceFile);
    if (referenceErrors) return referenceErrors;

    if (!TokenamiConfig.isCustomVariable(property.output)) {
      const valueErrors = this.#validateCssValue(alias, node, sourceFile);
      if (valueErrors) return valueErrors;
    }

    const warning = this.#matchToken(alias, node.initializer, sourceFile);
    if (selector) return warning ? [selector, warning] : [selector];
    if (warning) return [warning];
  }

  #validateSelector(
    property: TokenamiConfig.TokenProperty,
    node: ts.PropertyAssignment,
    sourceFile: ts.SourceFile
  ): ts.Diagnostic[] | undefined {
    const { variants } = TokenamiConfig.getTokenPropertySplit(property);
    if (!variants.length) return;

    const selector = variants.join('_');
    const isEmptyArbSelector = variants.includes('{}');
    const arbSuffix = isEmptyArbSelector
      ? ` Add an arbitrary selector or remove '${selector}'.`
      : '';

    return [
      {
        file: sourceFile,
        start: node.getStart(sourceFile),
        length: node.name.getWidth(sourceFile),
        messageText: `Selector '${selector}' does not exist in the Tokenami config.${arbSuffix}`,
        category: this.#ts.DiagnosticCategory.Error,
        code: ERROR_CODES.INVALID_PROPERTY,
      },
    ];
  }

  #validateComposeConfig(
    config: ts.ObjectLiteralExpression,
    sourceFile: ts.SourceFile
  ): ts.Diagnostic[] | undefined {
    const diagnostic = {
      file: sourceFile,
      messageText: `Compose styles must be statically extractable. Use 'includes' to reuse shared styles.`,
      category: this.#ts.DiagnosticCategory.Error,
      code: ERROR_CODES.EXPECT_EXTRACTABLE_COMPOSE,
    };

    for (const prop of config.properties) {
      if (this.#ts.isSpreadAssignment(prop)) {
        const start = prop.getStart(sourceFile);
        const length = prop.getWidth(sourceFile);
        return [{ ...diagnostic, start, length }];
      }

      if (!this.#ts.isPropertyAssignment(prop)) continue;

      const key = prop.name;
      const value = prop.initializer;

      if (this.#ts.isComputedPropertyName(key)) {
        const start = key.getStart(sourceFile);
        const length = key.getWidth(sourceFile);
        return [{ ...diagnostic, start, length }];
      }

      if (this.#ts.isObjectLiteralExpression(value)) {
        const error = this.#validateComposeConfig(value, sourceFile);
        if (error) return error;
        continue;
      }

      if (this.#ts.isIdentifier(key) || getLiteralValue(this.#ts, value) !== undefined) continue;
      const length = value.getWidth(sourceFile);
      if (length) return [{ ...diagnostic, start: value.getStart(sourceFile), length }];
    }
  }

  #validateCssValue(alias: string, node: ts.PropertyAssignment, sourceFile: ts.SourceFile) {
    if (!this.#ts.isStringLiteralLike(node.initializer)) return;

    const value = node.initializer.text.trim();
    // New CSS keywords and functions can reach browsers before the grammar catches up.
    const isSimpleValue = value
      .split(/\s+/)
      .every((part) => /^(?:auto|[+-]?\.?\d[a-z\d.%+-]*)$/i.test(part));
    if (!isSimpleValue) return;

    const properties = TokenamiConfig.getCSSPropertiesForAlias(alias, this.#config.system.aliases);
    if (!Array.isArray(properties)) return;
    for (const name of properties) {
      if (!supportedProperties.has(name as TokenamiConfig.CSSProperty)) continue;
      if (this.#config.system.customProperties?.[name]) continue;
      // CSS Text 4 allows percentages, but css-tree still expects a length.
      if (name === 'word-spacing' && !lexer.matchType('percentage', value).error) continue;
      const { error } = lexer.matchProperty(name, value);
      if (error?.name !== 'SyntaxMatchError') continue;

      return [
        {
          file: sourceFile,
          start: node.name.getStart(sourceFile),
          length: node.name.getWidth(sourceFile),
          messageText: `Type '"${value}"' is not assignable to CSS property '${name}'.`,
          category: this.#ts.DiagnosticCategory.Error,
          code: ERROR_CODES.INVALID_VALUE,
        },
      ];
    }
  }

  #shouldSuppressDiagnosticForNode(node: ts.Node, sourceFile: ts.SourceFile) {
    const start = node.getStart(sourceFile);
    const previousLine = getPreviousLineText(sourceFile, start);
    return /\/\/ @ts-ignore/.test(previousLine);
  }
}

interface TokenamiDiagnosticContext {
  typescript?: typeof ts;
  logger?: Logger;
  referenceTheme?: TokenamiConfig.Theme;
  matchesSource?: (fileName: string) => boolean;
  refreshDiagnostics?: () => void;
  configPath?: string;
}

/* -------------------------------------------------------------------------------------------------
 * Ignore comments
 * -----------------------------------------------------------------------------------------------*/

function getPreviousLineText(file: ts.SourceFile, start: number) {
  const line = file.getLineAndCharacterOfPosition(start).line;
  if (!line) return '';
  const starts = file.getLineStarts();
  return file.text.slice(starts[line - 1], starts[line]);
}

function isIgnoredLine(file: ts.SourceFile, start: number) {
  const previousLine = getPreviousLineText(file, start);
  return /^\s*\/\/\s*tokenami-ignore-next-line(?:\s|$)/.test(previousLine);
}

/* -------------------------------------------------------------------------------------------------
 * Config diagnostics
 * -----------------------------------------------------------------------------------------------*/

type ConfigDiagnostic = {
  path: readonly string[];
  messageText: string;
  code: number;
  alternatePath?: readonly string[];
};

function getConfigDiagnostics(config: TokenamiConfig.Config, referenceTheme: TokenamiConfig.Theme) {
  const diagnostics: ConfigDiagnostic[] = [];
  const validProperties = tokenami.getValidProperties(config);

  for (const [name, query] of Object.entries(config.system.queries ?? {})) {
    if (!config.system.selectors || !Object.hasOwn(config.system.selectors, name)) continue;
    const parts = tokenami.getSelectorFromConfig(name, config);
    const matchesQuery = parts.length === 2 && parts[0] === query && parts[1] === '&';
    if (matchesQuery) continue;

    diagnostics.push({
      path: ['system', 'selectors', name],
      alternatePath: ['system', 'queries', name],
      code: ERROR_CODES.INVALID_VALUE,
      messageText: `'system.selectors.${name}' and 'system.queries.${name}' must use the same at-rule with no extra selector constraints. Rename one or remove it.`,
    });
  }

  const configStringValues = getConfigStringValues(config);
  for (const { path, value } of configStringValues) {
    const pathLabel = getConfigPathLabel(path);
    if (value.includes('--_')) {
      // Theme values can include additional declarations, e.g. ---via: var(--gradient-via).
      visitVariableReferences(`value: ${value}`, 'declarationList', (name) => {
        const error = getPrivateVariableError(name.name, pathLabel);
        if (!error) return;
        diagnostics.push({
          path,
          code: ERROR_CODES.INVALID_VALUE,
          messageText: error,
        });
      });
    }

    // Grid accepts external CSS variables without a Tokenami property mapping.
    if (path[1] === 'grid') continue;
    const references = findConfigReferences(value);
    for (const reference of references) {
      if (reference.kind === 'token-value') {
        const { themeKey, token } = TokenamiConfig.getTokenValueParts(reference.value);
        const hasToken = referenceTheme[themeKey]?.[token] != null;
        if (hasToken) continue;

        diagnostics.push({
          path,
          code: ERROR_CODES.INVALID_VALUE,
          messageText: `Config value '${pathLabel}' references '${reference.value}', but '${themeKey}.${token}' does not exist in the Tokenami config.`,
        });
        continue;
      }

      const invalidProperty = getInvalidTokenProperty(reference.value, config, validProperties);
      if (!invalidProperty) continue;

      diagnostics.push({
        path,
        code: ERROR_CODES.INVALID_PROPERTY,
        messageText: `Config value '${pathLabel}' references '${reference.value}', but ${invalidProperty}.`,
      });
    }
  }

  return diagnostics;
}

function getConfigStringValues(config: TokenamiConfig.Config) {
  return [
    ...walkConfigStringValues(config.system.theme, ['system', 'theme']),
    ...walkConfigStringValues(config.system.globalStyles, ['system', 'globalStyles']),
    ...walkConfigStringValues(config.system.keyframes, ['system', 'keyframes']),
    ...walkConfigStringValues(config.system.grid, ['system', 'grid']),
  ];
}

function* walkConfigStringValues(
  input: unknown,
  path: readonly string[]
): Generator<{
  path: readonly string[];
  value: string;
}> {
  if (typeof input === 'string') {
    yield { path, value: input };
    return;
  }

  if (Array.isArray(input)) {
    for (const [index, item] of input.entries()) {
      const itemKey = String(index);
      yield* walkConfigStringValues(item, [...path, itemKey]);
    }
    return;
  }

  if (!input || typeof input !== 'object') return;

  for (const [key, value] of Object.entries(input)) {
    yield* walkConfigStringValues(value, [...path, key]);
  }
}

type ConfigReference =
  | { kind: 'token-value'; value: TokenamiConfig.TokenValue }
  | { kind: 'token-property'; value: TokenamiConfig.TokenProperty };

function* findConfigReferences(input: string): Generator<ConfigReference> {
  const tokens = tokenami.findTokens(input);

  for (const value of tokens) {
    if (TokenamiConfig.isCustomVariable(value) || value.startsWith('--_')) continue;

    const tokenValue = TokenamiConfig.TokenValue.safeParse(`var(${value})`);
    if (tokenValue.success) {
      yield { kind: 'token-value', value: tokenValue.output };
      continue;
    }

    const tokenProperty = TokenamiConfig.TokenProperty.safeParse(value);
    if (tokenProperty.success) {
      yield { kind: 'token-property', value: tokenProperty.output };
    }
  }
}

function getInvalidTokenProperty(
  property: TokenamiConfig.TokenProperty,
  config: TokenamiConfig.Config,
  validProperties: ReadonlySet<string>
) {
  const { alias, variants } = TokenamiConfig.getTokenPropertySplit(property);

  if (!validProperties.has(alias)) {
    return `property '${alias}' does not exist in the Tokenami config`;
  }

  const parts = TokenamiConfig.getTokenPropertyParts(property, config);
  if (!variants.length || parts) return;

  return `selector '${variants.join('_')}' does not exist in the Tokenami config`;
}

/* -------------------------------------------------------------------------------------------------
 * Config source locations
 * -----------------------------------------------------------------------------------------------*/

function getCreateConfigObject(typescript: typeof ts, sourceFile: ts.SourceFile) {
  function visit(node: ts.Node): ts.ObjectLiteralExpression | undefined {
    const isCreateConfigCall =
      typescript.isCallExpression(node) &&
      typescript.isIdentifier(node.expression) &&
      node.expression.text === 'createConfig';
    const config = isCreateConfigCall ? node.arguments[0] : undefined;
    if (config && typescript.isObjectLiteralExpression(config)) return config;

    return typescript.forEachChild(node, visit);
  }

  return visit(sourceFile);
}

function getConfigInitializerMap(typescript: typeof ts, config: ts.ObjectLiteralExpression) {
  const initializers = new Map<string, ts.Expression>();
  const entries = getConfigValueInitializerEntries(typescript, config);

  for (const { path, initializer } of entries) {
    initializers.set(path, initializer);
  }

  return initializers;
}

function* getConfigValueInitializerEntries(
  typescript: typeof ts,
  node: ts.Expression,
  pathPrefix: readonly string[] = []
): Generator<{ path: string; initializer: ts.Expression }> {
  if (typescript.isObjectLiteralExpression(node)) {
    for (const property of node.properties) {
      if (!typescript.isPropertyAssignment(property)) continue;
      const name = getPropertyName(typescript, property.name);
      if (!name) continue;
      yield* getConfigValueInitializerEntries(typescript, property.initializer, [
        ...pathPrefix,
        name,
      ]);
    }
    return;
  }

  if (typescript.isArrayLiteralExpression(node)) {
    yield { path: getConfigPathLabel(pathPrefix), initializer: node };
    for (const [index, element] of node.elements.entries()) {
      const elementKey = String(index);
      yield* getConfigValueInitializerEntries(typescript, element, [...pathPrefix, elementKey]);
    }
    return;
  }

  yield { path: getConfigPathLabel(pathPrefix), initializer: node };
}

function getConfigPathLabel(path: readonly string[]) {
  return path.join('.');
}

/* ---------------------------------------------------------------------------------------------- */

export { TokenamiDiagnostics };
