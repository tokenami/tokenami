import ts from 'typescript/lib/tsserverlibrary.js';
import * as TokenamiConfig from '@tokenami/config';
import * as pathe from 'pathe';
import { lexer } from 'css-tree';
import { getPropertyName, getReferenceTheme } from './common';
import * as tokenami from '../utils';
import {
  createTokenReferenceValidator,
  getPrivateVariableError,
  visitVariableReferences,
} from './token-references';
import { ComposeMatcher } from '../compose-matcher';
import * as ERROR_CODES from './error-codes';
import { createSelectorScan, type RecordSelector, RepeatedSelectors } from './repeated-selector';
import { createSelectorMatcher } from './matching-selector';
import { createTokenMatcher } from './matching-token';
import { Logger } from './logger';
import { supportedProperties } from '../supports';

/* -------------------------------------------------------------------------------------------------
 * TokenamiDiagnostics
 * -----------------------------------------------------------------------------------------------*/

interface TokenamiDiagnosticContext {
  typescript?: typeof ts;
  logger?: Logger;
  referenceTheme?: TokenamiConfig.Theme;
  refreshDiagnostics?: () => void;
  configPath?: string;
}

type ConfigDiagnostic = {
  path: readonly string[];
  messageText: string;
  code: number;
  alternatePath?: readonly string[];
};

class TokenamiDiagnostics {
  #ts: typeof ts;
  #config: TokenamiConfig.Config;
  #repeated: RepeatedSelectors;
  #compose: ComposeMatcher;
  #matchSelector: ReturnType<typeof createSelectorMatcher>;
  #matchToken: ReturnType<typeof createTokenMatcher>;
  #configPath?: string;
  #validateReferences: ReturnType<typeof createTokenReferenceValidator>;
  #configDiagnostics: ConfigDiagnostic[];

  constructor(config: TokenamiConfig.Config, context: TokenamiDiagnosticContext = {}) {
    this.#ts = context.typescript ?? ts;
    this.#config = config;
    this.#matchSelector = createSelectorMatcher(config, this.#ts);
    this.#matchToken = createTokenMatcher(config, this.#ts);
    this.#configPath = context.configPath;
    const theme = context.referenceTheme ?? getReferenceTheme(config.theme);
    this.#validateReferences = createTokenReferenceValidator(config, theme, this.#ts);
    this.#configDiagnostics = getConfigDiagnostics(config, theme);
    this.#compose = new ComposeMatcher(
      config.composeFunctions,
      (index, messageText) => {
        this.#configDiagnostics.push({
          path: ['composeFunctions', String(index)],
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
      (node, file) =>
        this.isConfigFile(file) ||
        this.#shouldSuppressDiagnosticForNode(node, file) ||
        isIgnoredLine(file, node.getStart(file)),
      context.refreshDiagnostics
    );
    context.logger?.log('Setting up diagnostics');
  }

  isConfigFile(sourceFile: ts.SourceFile) {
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
      yield this.#fileDiagnostics(file, scan).diagnostics;
    }
  }

  getSemanticDiagnostics(sourceFile: ts.SourceFile, files?: readonly ts.SourceFile[]) {
    const { diagnostics, excluded } = this.#fileDiagnostics(sourceFile);
    if (files) diagnostics.push(...this.#repeated.getWarnings(sourceFile, files, excluded));
    return diagnostics;
  }

  #fileDiagnostics(sourceFile: ts.SourceFile, scan?: ReturnType<typeof createSelectorScan>) {
    const diagnostics: ts.Diagnostic[] = [];
    const excluded = new Set<string>();
    if (this.#configDiagnostics.length) {
      const configDiagnostics = this.#validateConfig(sourceFile, this.#configDiagnostics);
      if (configDiagnostics) diagnostics.push(...configDiagnostics);
    }
    const collector = scan && this.#repeated.createCollector(sourceFile);
    const visit = (node: ts.Node) => {
      const nodeDiagnostics = this.#processNode(node, sourceFile, excluded, collector?.record);
      if (nodeDiagnostics) diagnostics.push(...nodeDiagnostics);
      this.#ts.forEachChild(node, visit);
    };
    this.#ts.forEachChild(sourceFile, visit);
    const reported = diagnostics.filter(
      ({ start }) => start == null || !isIgnoredLine(sourceFile, start)
    );
    if (scan && collector?.sites.length) scan(collector.sites, reported);
    return { diagnostics: reported, excluded };
  }

  #validateConfig(
    sourceFile: ts.SourceFile,
    configDiagnostics: ConfigDiagnostic[]
  ): ts.Diagnostic[] | undefined {
    if (this.#configPath && !this.isConfigFile(sourceFile)) return;

    const config = getCreateConfigObject(this.#ts, sourceFile);
    if (!config && !this.#configPath) return;

    const initializers = config && getConfigInitializerMap(this.#ts, config);
    const diagnostics = configDiagnostics.map((diagnostic) => {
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

    return diagnostics.length ? diagnostics : undefined;
  }

  getTokenFix(value: ts.Node, file: ts.SourceFile, start: number, end: number) {
    const node = this.#ts.findAncestor(value, this.#ts.isPropertyAssignment);
    if (!node) return;
    return this.#processNode(node, file)?.find(
      (diagnostic) =>
        diagnostic.start === start && diagnostic.length === end - start && diagnostic.token
    );
  }

  #processNode(
    node: ts.Node,
    sourceFile: ts.SourceFile,
    excluded?: Set<string>,
    record?: RecordSelector
  ): (ts.Diagnostic & { token?: string })[] | undefined {
    const styles = this.#compose.getStyles(node);
    if (styles) {
      if (this.#shouldSuppressDiagnosticForNode(node, sourceFile)) return;
      return this.#validateComposeConfig(styles, sourceFile);
    }

    if (this.#ts.isPropertyAssignment(node) && this.#ts.isStringLiteral(node.name)) {
      const property = TokenamiConfig.TokenProperty.safeParse(node.name.text);
      if (!property.success || this.#shouldSuppressDiagnosticForNode(node, sourceFile)) return;
      const parts = TokenamiConfig.getTokenPropertyParts(property.output, this.#config);
      if (!parts) return this.#validateSelector(property.output, node, sourceFile);

      // Check for a more specific selector suggestion even if a value error wins below.
      const selector = this.#matchSelector(parts, node, sourceFile);
      if (selector) excluded?.add(TokenamiConfig.getArbitrarySelector(parts.selector)!);
      else if (record && parts.selector?.startsWith('{')) {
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
  }

  #validateSelector(
    property: TokenamiConfig.TokenProperty,
    node: ts.PropertyAssignment,
    sourceFile: ts.SourceFile
  ): ts.Diagnostic[] | undefined {
    const { variants } = TokenamiConfig.getTokenPropertySplit(property);
    const isArbitrarySelector = variants.some(TokenamiConfig.getArbitrarySelector);
    if (!variants.length || isArbitrarySelector) return;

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
        return this.#validateComposeConfig(value, sourceFile);
      } else if (
        value.getText(sourceFile).length > 0 &&
        !this.#ts.isIdentifier(key) &&
        !this.#ts.isStringLiteral(value) &&
        !this.#ts.isNumericLiteral(value) &&
        !(
          this.#ts.isPrefixUnaryExpression(value) &&
          value.operator === this.#ts.SyntaxKind.MinusToken &&
          this.#ts.isNumericLiteral(value.operand)
        )
      ) {
        const start = value.getStart(sourceFile);
        const length = value.getWidth(sourceFile);
        return [{ ...diagnostic, start, length }];
      }
    }
  }

  #validateCssValue(alias: string, node: ts.PropertyAssignment, sourceFile: ts.SourceFile) {
    if (!this.#ts.isStringLiteralLike(node.initializer)) return;

    const value = node.initializer.text.trim();
    // New CSS keywords and functions can reach browsers before the grammar catches up.
    const simple = value
      .split(/\s+/)
      .every((part) => /^(?:auto|[+-]?\.?\d[a-z\d.%+-]*)$/i.test(part));
    if (!simple) return;

    const properties = TokenamiConfig.getCSSPropertiesForAlias(alias, this.#config.aliases);
    if (!Array.isArray(properties)) return;
    for (const name of properties) {
      if (!supportedProperties.has(name as TokenamiConfig.CSSProperty)) continue;
      if (this.#config.customProperties?.[name]) continue;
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
    return /\/\/ @ts-ignore/.test(getPreviousLineText(sourceFile, node.getStart(sourceFile)));
  }
}

function getPreviousLineText(file: ts.SourceFile, start: number) {
  const line = file.getLineAndCharacterOfPosition(start).line;
  if (!line) return '';
  const starts = file.getLineStarts();
  return file.text.slice(starts[line - 1], starts[line]);
}

function isIgnoredLine(file: ts.SourceFile, start: number) {
  return /^\s*\/\/\s*tokenami-ignore-next-line(?:\s|$)/.test(getPreviousLineText(file, start));
}

function getConfigDiagnostics(config: TokenamiConfig.Config, referenceTheme: TokenamiConfig.Theme) {
  const diagnostics: ConfigDiagnostic[] = [];
  const validProperties = tokenami.getValidProperties(config);

  for (const [name, query] of Object.entries(config.queries ?? {})) {
    if (!config.selectors || !Object.hasOwn(config.selectors, name)) continue;
    const parts = tokenami.getSelectorFromConfig(name, config);
    const matchesQuery = parts.length === 2 && parts[0] === query && parts[1] === '&';
    if (matchesQuery) continue;

    diagnostics.push({
      path: ['selectors', name],
      alternatePath: ['queries', name],
      code: ERROR_CODES.INVALID_VALUE,
      messageText: `'selectors.${name}' and 'queries.${name}' must use the same at-rule with no extra selector constraints. Rename one or remove it.`,
    });
  }

  for (const { path, value } of getConfigStringValues(config)) {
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
    if (path[0] === 'grid') continue;
    for (const reference of findConfigReferences(value)) {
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
    ...walkConfigStringValues(config.theme, ['theme']),
    ...walkConfigStringValues(config.globalStyles, ['globalStyles']),
    ...walkConfigStringValues(config.keyframes, ['keyframes']),
    ...walkConfigStringValues(config.grid, ['grid']),
  ];
}

function* walkConfigStringValues(
  input: unknown,
  path: readonly string[] = []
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
      yield* walkConfigStringValues(item, [...path, String(index)]);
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

function findConfigReferences(input: string) {
  const references: ConfigReference[] = [];

  for (const value of tokenami.findTokens(input)) {
    if (TokenamiConfig.isCustomVariable(value) || value.startsWith('--_')) continue;

    const tokenValue = TokenamiConfig.TokenValue.safeParse(`var(${value})`);
    if (tokenValue.success) {
      references.push({ kind: 'token-value', value: tokenValue.output });
      continue;
    }

    const tokenProperty = TokenamiConfig.TokenProperty.safeParse(value);
    if (tokenProperty.success) {
      references.push({ kind: 'token-property', value: tokenProperty.output });
    }
  }

  return references;
}

function getInvalidTokenProperty(
  property: TokenamiConfig.TokenProperty,
  config: TokenamiConfig.Config,
  validProperties: ReadonlySet<string>
) {
  const { alias, variants } = TokenamiConfig.getTokenPropertySplit(property);
  const isArbitrarySelector = variants.some(TokenamiConfig.getArbitrarySelector);
  const parts = TokenamiConfig.getTokenPropertyParts(property, config);

  if (!validProperties.has(alias)) {
    return `property '${alias}' does not exist in the Tokenami config`;
  }

  if (isArbitrarySelector || !variants.length || parts) return;

  return `selector '${variants.join('_')}' does not exist in the Tokenami config`;
}

function getCreateConfigObject(typescript: typeof ts, sourceFile: ts.SourceFile) {
  let config: ts.ObjectLiteralExpression | undefined;

  function visit(node: ts.Node) {
    if (config) return;

    if (
      typescript.isCallExpression(node) &&
      typescript.isIdentifier(node.expression) &&
      node.expression.text === 'createConfig' &&
      node.arguments[0] &&
      typescript.isObjectLiteralExpression(node.arguments[0])
    ) {
      config = node.arguments[0];
      return;
    }

    typescript.forEachChild(node, visit);
  }

  visit(sourceFile);
  return config;
}

function getConfigInitializerMap(typescript: typeof ts, config: ts.ObjectLiteralExpression) {
  const initializers = new Map<string, ts.Expression>();

  for (const { path, initializer } of getConfigValueInitializerEntries(typescript, config)) {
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
      yield* getConfigValueInitializerEntries(typescript, element, [...pathPrefix, String(index)]);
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
