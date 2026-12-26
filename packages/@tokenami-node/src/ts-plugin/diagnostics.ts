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
import { createSelectorMatcher } from './matching-selector';
import { createTokenMatcher } from './matching-token';
import { Logger } from './logger';
import { supportedProperties } from '../supports';

/* -------------------------------------------------------------------------------------------------
 * TokenamiDiagnostics
 * -----------------------------------------------------------------------------------------------*/

interface TokenamiDiagnosticContext {
  logger?: Logger;
  refreshDiagnostics?: () => void;
  configPath?: string;
}

type ConfigReferenceDiagnostic = {
  path: readonly string[];
  messageText: string;
  code: number;
};

type SelectorSite = {
  selector: string;
  file: ts.SourceFile;
  start: number;
  length: number;
};

class TokenamiDiagnostics {
  #config: TokenamiConfig.Config;
  #selectorSites = new WeakMap<ts.SourceFile, SelectorSite[]>();
  #refreshDiagnostics?: () => void;
  #pendingBatch?: NodeJS.Immediate;
  #indexedFiles: readonly ts.SourceFile[] = [];
  #selectorIndex = new Map<string, SelectorSite[]>();
  #fileOrder = new WeakMap<ts.SourceFile, number>();
  #compose: ComposeMatcher;
  #matchSelector: ReturnType<typeof createSelectorMatcher>;
  #matchToken: ReturnType<typeof createTokenMatcher>;
  #configPath?: string;
  #validateReferences: ReturnType<typeof createTokenReferenceValidator>;
  #configDiagnostics: ConfigReferenceDiagnostic[];

  constructor(config: TokenamiConfig.Config, context: TokenamiDiagnosticContext = {}) {
    this.#config = config;
    this.#matchSelector = createSelectorMatcher(config);
    this.#matchToken = createTokenMatcher(config);
    this.#configPath = context.configPath;
    this.#refreshDiagnostics = context.refreshDiagnostics;
    this.#validateReferences = createTokenReferenceValidator(config);
    this.#configDiagnostics = getConfigReferenceDiagnostics(config);
    this.#compose = new ComposeMatcher(config.composeFunctions, (index, messageText) => {
      this.#configDiagnostics.push({
        path: ['composeFunctions', String(index)],
        code: ERROR_CODES.INVALID_VALUE,
        messageText,
      });
    });
    context.logger?.log('Setting up diagnostics');
  }

  isConfigFile(sourceFile: ts.SourceFile) {
    return (
      !!this.#configPath &&
      pathe.normalize(sourceFile.fileName) === pathe.normalize(this.#configPath)
    );
  }

  getSemanticDiagnostics(sourceFile: ts.SourceFile, files?: readonly ts.SourceFile[]) {
    const diagnostics: ts.Diagnostic[] = [];

    if (sourceFile) {
      if (this.#configDiagnostics.length) {
        const configDiagnostics = this.#validateConfig(sourceFile, this.#configDiagnostics);
        if (configDiagnostics) diagnostics.push(...configDiagnostics);
      }

      const processNode = this.#processNode.bind(this);
      ts.forEachChild(sourceFile, function nextNode(node: ts.Node): void {
        const nodeDiagnostics = processNode(node, sourceFile);
        if (nodeDiagnostics) diagnostics.push(...nodeDiagnostics);
        ts.forEachChild(node, nextNode);
      });

      if (!files || this.#pendingBatch) return diagnostics;
      const sites = this.#getSelectorSites(sourceFile);
      if (sites.length) {
        this.#updateSelectorIndex(files);
        if (this.#pendingBatch) return diagnostics;
        // Prefer a specific existing selector or ordering diagnostic over a generic suggestion.
        const covered = new Set(
          diagnostics
            .filter(
              ({ code }) =>
                code === ERROR_CODES.MATCHING_SELECTOR || code === ERROR_CODES.SELECTOR_ORDER
            )
            .map(({ start }) => start)
        );
        for (const site of sites) {
          if (covered.has(site.start)) continue;
          const uses = this.#selectorIndex.get(site.selector);
          if (!uses?.[1]) continue;
          const first = uses[0]!;
          const isFirst = site === first;
          diagnostics.push(this.#selectorWarning(site, isFirst ? uses[1] : first, isFirst));
        }
      }
    }

    return diagnostics;
  }

  hasArbitrarySelectors(file: ts.SourceFile) {
    return this.#getSelectorSites(file).length > 0;
  }

  // TypeScript reuses unchanged source files across program snapshots.
  #getSelectorSites(file: ts.SourceFile) {
    const cached = this.#selectorSites.get(file);
    if (cached) return cached;
    const sites: SelectorSite[] = [];
    this.#selectorSites.set(file, sites);
    if (
      file.isDeclarationFile ||
      file.fileName.includes('/node_modules/') ||
      this.isConfigFile(file)
    )
      return sites;
    if (!file.text.includes('--') && !/\\[ux]/.test(file.text)) return sites;

    const visit = (node: ts.Node) => {
      if (ts.isObjectLiteralExpression(node)) {
        // Multiple properties and conditions on one object count as a single use.
        const seen = new Set<string>();
        for (const prop of node.properties) {
          if (!ts.isPropertyAssignment(prop) || !ts.isStringLiteral(prop.name)) continue;
          if (!prop.name.text.includes('{') || this.#shouldSuppressDiagnosticForNode(prop, file))
            continue;
          const property = TokenamiConfig.TokenProperty.safeParse(prop.name.text);
          if (!property.success) continue;
          const parts = TokenamiConfig.getTokenPropertyParts(property.output, this.#config);
          const selector = TokenamiConfig.getArbitrarySelector(parts?.selector);
          if (!selector || seen.has(selector)) continue;
          seen.add(selector);
          sites.push({
            selector,
            file,
            start: prop.name.getStart(file),
            length: prop.name.getWidth(file),
          });
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
    // A nested object can precede a later property on its enclosing object.
    return sites.sort((a, b) => a.start - b.start);
  }

  dispose() {
    if (this.#pendingBatch) clearImmediate(this.#pendingBatch);
    this.#pendingBatch = undefined;
  }

  // Finish one snapshot even if the user keeps typing. The refreshed diagnostic
  // request reconciles edits against the latest program before exposing warnings.
  #buildSelectorIndex(files: readonly ts.SourceFile[], refresh: () => void) {
    let i = 0;
    const batch = () => {
      const deadline = performance.now() + 3;
      const end = Math.min(i + 64, files.length);
      do {
        this.#addSelectorSites(files[i]!, i, true);
        i++;
      } while (i < end && performance.now() < deadline);
      if (i < files.length) {
        this.#pendingBatch = setImmediate(batch);
        return;
      }
      this.#indexedFiles = files;
      this.#pendingBatch = undefined;
      refresh();
    };
    this.#pendingBatch = setImmediate(batch);
  }

  #updateSelectorIndex(files: readonly ts.SourceFile[]): void {
    const previous = this.#indexedFiles;
    if (files === previous) return;
    if (!previous.length && files.length && this.#refreshDiagnostics) {
      return this.#buildSelectorIndex(files, this.#refreshDiagnostics);
    }
    // Programs expose snapshots, not a change list. Compare references before touching sites.
    // Rebuild in source order if files moved, so no old positions survive a project reload.
    const changed: number[] = [];
    for (let i = 0; i < files.length; i++) {
      if (files[i] === previous[i]) continue;
      if (previous[i] && previous[i]!.fileName !== files[i]!.fileName) {
        this.#selectorIndex.clear();
        this.#indexedFiles = [];
        return this.#updateSelectorIndex(files);
      }
      changed.push(i);
    }
    for (let i = files.length; i < previous.length; i++) this.#removeSelectorSites(previous[i]!);
    for (const i of changed) {
      const file = files[i]!;
      if (previous[i]) this.#removeSelectorSites(previous[i]!);
      this.#addSelectorSites(file, i, i >= previous.length);
    }
    this.#indexedFiles = files;
  }

  #addSelectorSites(file: ts.SourceFile, i: number, append: boolean) {
    this.#fileOrder.set(file, i);
    for (const site of this.#getSelectorSites(file)) {
      const uses = this.#selectorIndex.get(site.selector);
      if (!uses) this.#selectorIndex.set(site.selector, [site]);
      else if (append) uses.push(site);
      else uses.splice(this.#sitePosition(uses, site), 0, site);
    }
  }

  #removeSelectorSites(file: ts.SourceFile) {
    for (const site of this.#getSelectorSites(file)) {
      const uses = this.#selectorIndex.get(site.selector)!;
      uses.splice(this.#sitePosition(uses, site), 1);
      if (!uses.length) this.#selectorIndex.delete(site.selector);
    }
  }

  // Preserve program order regardless of which editor tab requests diagnostics first.
  #sitePosition(uses: SelectorSite[], site: SelectorSite) {
    const order = this.#fileOrder.get(site.file)!;
    let low = 0;
    let high = uses.length;
    while (low < high) {
      const mid = (low + high) >>> 1;
      const other = uses[mid]!;
      const comparison = this.#fileOrder.get(other.file)! - order || other.start - site.start;
      if (comparison < 0) low = mid + 1;
      else high = mid;
    }
    return low;
  }

  #selectorWarning(site: SelectorSite, related: SelectorSite, isFirst: boolean): ts.Diagnostic {
    const { file, start, length, selector } = site;
    return {
      file,
      start,
      length,
      category: ts.DiagnosticCategory.Warning,
      code: ERROR_CODES.REPEATED_ARBITRARY_SELECTOR,
      messageText: `Repeated arbitrary selector '{${selector}}'. Consider a named selector.`,
      relatedInformation: [
        {
          file: related.file,
          start: related.start,
          length: related.length,
          category: ts.DiagnosticCategory.Message,
          code: ERROR_CODES.REPEATED_ARBITRARY_SELECTOR,
          messageText: isFirst ? 'Also used here.' : 'First used here.',
        },
      ],
    };
  }

  #validateConfig(
    sourceFile: ts.SourceFile,
    configDiagnostics: ConfigReferenceDiagnostic[]
  ): ts.Diagnostic[] | undefined {
    if (this.#configPath && !this.isConfigFile(sourceFile)) return;

    const config = getCreateConfigObject(sourceFile);
    if (!config && !this.#configPath) return;

    const initializers = config && getConfigInitializerMap(config);
    const diagnostics = configDiagnostics.map((diagnostic) => {
      const pathKey = getConfigPathLabel(diagnostic.path);
      const initializer =
        initializers?.get(pathKey) ?? config ?? sourceFile.getFirstToken() ?? sourceFile;

      return {
        file: sourceFile,
        start: initializer.getStart(sourceFile),
        length: initializer.getWidth(sourceFile),
        messageText: diagnostic.messageText,
        category: ts.DiagnosticCategory.Error,
        code: diagnostic.code,
      };
    });

    return diagnostics.length ? diagnostics : undefined;
  }

  getTokenFix(value: ts.Node, file: ts.SourceFile, start: number, end: number) {
    const node = ts.findAncestor(value, ts.isPropertyAssignment);
    if (!node) return;
    return this.#processNode(node, file)?.find(
      (diagnostic) =>
        diagnostic.start === start && diagnostic.length === end - start && diagnostic.token
    );
  }

  #processNode(
    node: ts.Node,
    sourceFile: ts.SourceFile
  ): (ts.Diagnostic & { token?: string })[] | undefined {
    const styles = this.#compose.getStyles(node);
    if (styles) {
      if (this.#shouldSuppressDiagnosticForNode(node, sourceFile)) return;
      return this.#validateComposeConfig(styles, sourceFile);
    }

    if (ts.isPropertyAssignment(node) && ts.isStringLiteral(node.name)) {
      const property = TokenamiConfig.TokenProperty.safeParse(node.name.text);
      if (!property.success || this.#shouldSuppressDiagnosticForNode(node, sourceFile)) return;
      const parts = TokenamiConfig.getTokenPropertyParts(property.output, this.#config);
      if (!parts) return this.#validateSelector(property.output, node, sourceFile);

      const { alias } = parts;
      const referenceErrors = this.#validateReferences(alias, node.initializer, sourceFile);
      if (referenceErrors) return referenceErrors;

      if (!TokenamiConfig.isCustomVariable(property.output)) {
        const valueErrors = this.#validateCssValue(alias, node, sourceFile);
        if (valueErrors) return valueErrors;
      }

      const warning = this.#matchToken(alias, node.initializer, sourceFile);
      const selector = this.#matchSelector(parts.selector, node, sourceFile);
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
        category: ts.DiagnosticCategory.Error,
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
      category: ts.DiagnosticCategory.Error,
      code: ERROR_CODES.EXPECT_EXTRACTABLE_COMPOSE,
    };

    for (const prop of config.properties) {
      if (ts.isSpreadAssignment(prop)) {
        const start = prop.getStart(sourceFile);
        const length = prop.getWidth(sourceFile);
        return [{ ...diagnostic, start, length }];
      }

      if (!ts.isPropertyAssignment(prop)) continue;

      const key = prop.name;
      const value = prop.initializer;

      if (ts.isComputedPropertyName(key)) {
        const start = key.getStart(sourceFile);
        const length = key.getWidth(sourceFile);
        return [{ ...diagnostic, start, length }];
      }

      if (ts.isObjectLiteralExpression(value)) {
        return this.#validateComposeConfig(value, sourceFile);
      } else if (
        value.getText(sourceFile).length > 0 &&
        !ts.isIdentifier(key) &&
        !ts.isStringLiteral(value) &&
        !ts.isNumericLiteral(value) &&
        !(
          ts.isPrefixUnaryExpression(value) &&
          value.operator === ts.SyntaxKind.MinusToken &&
          ts.isNumericLiteral(value.operand)
        )
      ) {
        const start = value.getStart(sourceFile);
        const length = value.getWidth(sourceFile);
        return [{ ...diagnostic, start, length }];
      }
    }
  }

  #validateCssValue(alias: string, node: ts.PropertyAssignment, sourceFile: ts.SourceFile) {
    if (!ts.isStringLiteralLike(node.initializer)) return;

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
      const { error } = lexer.matchProperty(name, value);
      if (error?.name !== 'SyntaxMatchError') continue;

      return [
        {
          file: sourceFile,
          start: node.name.getStart(sourceFile),
          length: node.name.getWidth(sourceFile),
          messageText: `Type '"${value}"' is not assignable to CSS property '${name}'.`,
          category: ts.DiagnosticCategory.Error,
          code: ERROR_CODES.INVALID_VALUE,
        },
      ];
    }
  }

  #shouldSuppressDiagnosticForNode(node: ts.Node, sourceFile: ts.SourceFile) {
    if (!sourceFile) return false;
    const lineStarts = sourceFile.getLineStarts();
    const nodeStartPos = node.getStart(sourceFile);
    const nodeStartLine = sourceFile.getLineAndCharacterOfPosition(nodeStartPos).line;
    if (nodeStartLine > 0) {
      const previousLineStartPos = lineStarts[nodeStartLine - 1] || 0;
      const previousLineEndPos = lineStarts[nodeStartLine] || 0;
      const previousLineText = sourceFile.text.substring(previousLineStartPos, previousLineEndPos);
      return /\/\/ @ts-ignore/.test(previousLineText);
    }
    return false;
  }
}

function getConfigReferenceDiagnostics(config: TokenamiConfig.Config) {
  const diagnostics: ConfigReferenceDiagnostic[] = [];
  const validProperties = tokenami.getValidProperties(config);
  const referenceTheme = getReferenceTheme(config.theme);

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

function getCreateConfigObject(sourceFile: ts.SourceFile) {
  let config: ts.ObjectLiteralExpression | undefined;

  function visit(node: ts.Node) {
    if (config) return;

    if (
      ts.isCallExpression(node) &&
      ts.isIdentifier(node.expression) &&
      node.expression.text === 'createConfig' &&
      node.arguments[0] &&
      ts.isObjectLiteralExpression(node.arguments[0])
    ) {
      config = node.arguments[0];
      return;
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return config;
}

function getConfigInitializerMap(config: ts.ObjectLiteralExpression) {
  const initializers = new Map<string, ts.Expression>();

  for (const { path, initializer } of getConfigValueInitializerEntries(config)) {
    initializers.set(path, initializer);
  }

  return initializers;
}

function* getConfigValueInitializerEntries(
  node: ts.Expression,
  pathPrefix: readonly string[] = []
): Generator<{ path: string; initializer: ts.Expression }> {
  if (ts.isObjectLiteralExpression(node)) {
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property)) continue;
      const name = getPropertyName(property.name);
      if (!name) continue;
      yield* getConfigValueInitializerEntries(property.initializer, [...pathPrefix, name]);
    }
    return;
  }

  if (ts.isArrayLiteralExpression(node)) {
    for (const [index, element] of node.elements.entries()) {
      yield* getConfigValueInitializerEntries(element, [...pathPrefix, String(index)]);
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
