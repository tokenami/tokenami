import * as Tokenami from '@tokenami/config';
import { findSourceFiles } from './source-files';
import * as fs from 'fs';
import * as csstree from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import * as pathe from 'pathe';
import * as sheet from './sheet';
import * as utils from './utils';
import { ComposeMatcher, getLiteralValue } from './compose-matcher';

type ComposeBlock = Record<string, string | number>;
type ComposeBlocks = Record<`.${string}`, ComposeBlock>;

interface UsedTokens {
  utilities: Tokenami.TokenProperty[];
  // Published stylesheets already contain expanded property names.
  publishedUtilities?: Tokenami.TokenProperty[];
  properties: Tokenami.TokenProperty[];
  values: Tokenami.TokenValue[];
  composeBlocks: ComposeBlocks;
}

interface FileTokens {
  prevComposeBlocks: ComposeBlocks[];
  current: UsedTokens;
}

const HMR_COMPOSE_BLOCK_HISTORY_LIMIT = 3;

/* -------------------------------------------------------------------------------------------------
 * TokenStore
 * -----------------------------------------------------------------------------------------------*/

class TokenStore {
  #config: Tokenami.Config;
  #compose: ComposeMatcher;
  #tokensByFile = new Map<string, FileTokens>();

  constructor(config: Tokenami.Config) {
    this.#compose = new ComposeMatcher(config.composeFunctions);
    this.#config = config;
  }

  updateConfig(config: Tokenami.Config) {
    this.#compose = new ComposeMatcher(config.composeFunctions);
    this.#config = config;
  }

  getConfig() {
    return this.#config;
  }

  updateFile(filePath: string, content: string, options?: { mode?: 'hmr' | 'build' }) {
    const tokens = scanFileContent(filePath, content, this.#config.system.theme, this.#compose);
    const fileTokens = this.#tokensByFile.get(filePath);
    const isHmr = options?.mode === 'hmr';
    const prevComposeBlocks = isHmr && fileTokens ? this.#mergePrevComposeBlocks(fileTokens) : [];
    this.#tokensByFile.set(filePath, { prevComposeBlocks, current: tokens });
  }

  removeFile(filePath: string) {
    this.#tokensByFile.delete(filePath);
  }

  hasFile(filePath: string) {
    return this.#tokensByFile.has(filePath);
  }

  clear() {
    this.#tokensByFile.clear();
  }

  getFileCount() {
    return this.#tokensByFile.size;
  }

  getTokens(include?: (file: string) => boolean, updates?: TokenStore): UsedTokens {
    const utilities = new Set<Tokenami.TokenProperty>();
    const publishedUtilities = new Set<Tokenami.TokenProperty>();
    const properties = new Set<Tokenami.TokenProperty>();
    const values = new Set<Tokenami.TokenValue>();
    const composeBlocks: ComposeBlocks = {};

    // Vite transforms can introduce tokens that aren't present in the source.
    for (const source of updates ? [this, updates] : [this]) {
      for (const [file, { current, prevComposeBlocks }] of source.#tokensByFile) {
        if (include && !include(file)) continue;
        for (const key of current.utilities) utilities.add(key);
        for (const key of current.publishedUtilities ?? []) publishedUtilities.add(key);
        for (const key of current.properties) properties.add(key);
        for (const value of current.values) values.add(value);
        Object.assign(composeBlocks, ...prevComposeBlocks, current.composeBlocks);
      }
    }
    return {
      properties: [...properties],
      values: [...values],
      composeBlocks,
      utilities: [...utilities],
      publishedUtilities: [...publishedUtilities],
    };
  }

  #mergePrevComposeBlocks(fileTokens: FileTokens) {
    const merged = [fileTokens.current.composeBlocks, ...fileTokens.prevComposeBlocks];
    return merged.slice(0, HMR_COMPOSE_BLOCK_HISTORY_LIMIT);
  }
}

/* -------------------------------------------------------------------------------------------------
 * findUsedTokens
 * -----------------------------------------------------------------------------------------------*/

async function findUsedTokens(cwd: string, config: Tokenami.Config): Promise<UsedTokens> {
  const entries = await findSourceFiles(cwd, config);
  const store = new TokenStore(config);

  entries.forEach((entry) => {
    const path = pathe.join(cwd, entry);
    const fileContent = fs.readFileSync(path, 'utf8');
    store.updateFile(entry, fileContent);
  });

  return store.getTokens();
}

/* -------------------------------------------------------------------------------------------------
 * scanFileContent
 * -----------------------------------------------------------------------------------------------*/

function scanFileContent(
  file: string,
  content: string,
  theme: Tokenami.Config['system']['theme'],
  compose: ComposeMatcher
): UsedTokens {
  const counts = new Map<string, number>();
  const keys = utils.findTokens(content);
  for (const key of keys) {
    const count = counts.get(key) ?? 0;
    counts.set(key, count + 1);
  }
  const uniqueKeys = [...counts.keys()];
  const tokens = matchTokens(uniqueKeys, theme);
  const composeBlocks: ComposeBlocks = {};
  // Utility names come directly from the token scan, even in quoted attributes.
  // Only extracted component defaults require a JavaScript syntax tree.
  if (/\.css$/i.test(file)) {
    if (!content.includes('@layer')) return { ...tokens, utilities: [], composeBlocks };
    const published = scanPublishedSheet(content);
    // Include keys recovered from published utilities and component declarations.
    const properties = new Set([...tokens.properties, ...published.utilities]);
    for (const styles of Object.values(published.composeBlocks)) {
      for (const key of Object.keys(styles)) properties.add(key as Tokenami.TokenProperty);
    }
    return {
      ...tokens,
      properties: [...properties],
      utilities: [],
      publishedUtilities: published.utilities,
      composeBlocks: published.composeBlocks,
    };
  }

  if (compose.mayContainCall(content)) {
    const scan = (source: string, kind?: ts.ScriptKind) => {
      const blocks = findComposeBlocks(source, compose, kind);
      for (const styles of blocks) {
        // A key used only in extracted defaults needs no utility selector.
        for (const key in styles) {
          const count = counts.get(key) ?? 0;
          counts.set(key, count - 1);
        }
        composeBlocks[`.${Tokenami.generateClassName(styles)}`] = styles;
      }
    };
    const isMarkup = !/\.[cm]?[jt]sx?$/i.test(file) && /^\s*(?:<|---)/.test(content);
    if (isMarkup) scanMarkup(content, compose, scan);
    else scan(content);
  }
  const utilities = tokens.properties.filter((key) => (counts.get(key) ?? 0) > 0);
  return { ...tokens, composeBlocks, utilities };
}

const MARKUP_BOUNDARY = /<!--|<(script|style)(?=[\s/>])|(?<![=<>!])=\s*(["'])/gi;

// A TSX parse of an entire template treats <script> bodies and quoted
// bindings as text. The token scan still finds the keys, but without the
// compose call we cannot reproduce the component class or its default values.
// Isolate just the code regions and let TypeScript parse the expressions.
function scanMarkup(
  source: string,
  compose: ComposeMatcher,
  scan: (code: string, kind?: ts.ScriptKind) => void
) {
  // Advance past each region once. Never join text from opposite sides of a comment.
  let start = 0;
  // Boundaries before this offset belong to a region that was already handled.
  let position = 0;
  const opening = source.match(/^\s*---[ \t]*\r?\n/);
  if (opening) {
    const frontmatterStart = opening[0].length;
    const body = source.slice(frontmatterStart);
    const [fence] = body.matchAll(/^---[ \t]*\r?$/gm);
    if (fence) {
      const frontmatter = body.slice(0, fence.index);
      scan(frontmatter, ts.ScriptKind.TS);
      position = frontmatterStart + fence.index + fence[0].length;
      start = position;
    }
  }

  function scanUntil(end: number) {
    const markup = source.slice(start, end);
    if (compose.mayContainCall(markup)) scan(markup);
  }

  const boundaries = source.matchAll(MARKUP_BOUNDARY);
  for (const match of boundaries) {
    if (match.index < position) continue;
    const [boundary, tag, quote] = match;
    const boundaryEnd = match.index + boundary.length;
    if (quote) {
      const end = source.indexOf(quote, boundaryEnd);
      if (end < 0) break;
      const value = source.slice(boundaryEnd, end);
      position = end + 1;
      if (!compose.mayContainCall(value)) continue;
      scanUntil(match.index);
      const code = value
        .replace(/&(?:quot|#34|#x22);/g, '"')
        .replace(/&(?:apos|#39|#x27);/g, "'")
        .replace(/&amp;/g, '&');
      scan('(' + code + ')', ts.ScriptKind.TS);
      start = position;
      continue;
    }
    scanUntil(match.index);
    if (tag) {
      const open = tagEnd(source, boundaryEnd);
      if (open < 0) return;
      const isScript = tag.toLowerCase() === 'script';
      const body = source.slice(open + 1);
      const bodyLength = body.search(isScript ? /<\/script(?=[\s/>])/i : /<\/style(?=[\s/>])/i);
      const end = bodyLength < 0 ? source.length : open + 1 + bodyLength;
      if (isScript) {
        const attributes = source.slice(boundaryEnd, open);
        const isJsx = /\blang\s*=\s*["'][jt]sx["']/i.test(attributes);
        const code = source.slice(open + 1, end);
        scan(code, isJsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      }
      const last = tagEnd(source, end);
      start = last < 0 ? source.length : last + 1;
    } else {
      const end = source.indexOf('-->', boundaryEnd);
      start = end < 0 ? source.length : end + 3;
    }
    position = start;
  }
  scanUntil(source.length);
}

// A generic type parameter in a quoted attribute can contain '>'.
function tagEnd(source: string, offset: number) {
  for (let i = offset; i < source.length; i++) {
    const char = source[i];
    if (char === '>') return i;
    if (char === '"' || char === "'") {
      i = source.indexOf(char, i + 1);
      if (i < 0) break;
    }
  }
  return -1;
}

function findComposeBlocks(
  content: string,
  compose: ComposeMatcher,
  scriptKind = ts.ScriptKind.TSX
): ComposeBlock[] {
  const sourceFile = ts.createSourceFile(
    'tokenami.tsx',
    content,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  );
  const blocks: ComposeBlock[] = [];

  function visit(node: ts.Node) {
    const definition = compose.getStyles(node);
    if (definition) {
      const styles = getComposeBlockStyles(definition);
      if (styles) blocks.push(styles);
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return blocks;
}

function getComposeBlockStyles(node: ts.ObjectLiteralExpression): ComposeBlock | undefined {
  let styles: ComposeBlock | undefined;

  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    if (!ts.isStringLiteral(property.name) && !ts.isNumericLiteral(property.name)) continue;

    const value = getLiteralValue(ts, property.initializer);
    if (value === undefined) continue;

    styles ??= {};
    styles[property.name.text] = value;
  }

  return styles;
}

function matchTokens(keys: readonly string[], theme: Tokenami.Config['system']['theme']) {
  const gridProperty = Tokenami.gridProperty();
  const variableMatches = keys.filter((match) => match !== gridProperty);

  const values = variableMatches.flatMap((match) => {
    const valueProperty = Tokenami.TokenValue.safeParse(`var(${match})`);
    if (!valueProperty.success) return [];
    const themeValues = utils.getThemeValuesByThemeMode(valueProperty.output, theme);
    return Object.entries(themeValues).length ? [valueProperty.output] : [];
  });

  const valueNames = new Set<string>(values);
  const properties = variableMatches.flatMap((match) => {
    const tokenProperty = Tokenami.TokenProperty.safeParse(match);
    const isValue = valueNames.has(`var(${match})`);
    if (isValue || !tokenProperty.success) return [];
    return tokenProperty.output;
  });

  return { properties, values };
}

/* -------------------------------------------------------------------------------------------------
 * scanPublishedSheet
 * -----------------------------------------------------------------------------------------------*/

function scanPublishedSheet(content: string) {
  // Parse var() even in custom property utilities. Keep the original source
  // for component values so re-importing a sheet preserves their token spacing.
  const ast = csstree.parse(content, { parseCustomProperty: true, positions: true });
  const utilities: Tokenami.TokenProperty[] = [];
  const composeBlocks: ComposeBlocks = {};
  csstree.walk(ast, {
    visit: 'Atrule',
    enter(node: csstree.Atrule) {
      if (node.name !== 'layer' || !node.prelude || !node.block) return;
      const layer = csstree.generate(node.prelude);
      if (layer !== sheet.LAYERS.BASE && layer !== sheet.LAYERS.COMPONENTS) return;
      csstree.walk(node.block, {
        visit: 'Rule',
        enter(rule: csstree.Rule) {
          if (rule.prelude.type !== 'SelectorList') return;
          if (layer === sheet.LAYERS.BASE) {
            const ruleUtilities = getPublishedUtilities(rule);
            utilities.push(...ruleUtilities);
            return;
          }

          // tkc groups identical declarations across components. A single class
          // can receive its defaults from several different selector lists.
          const styles = getPublishedStyles(rule, content);
          if (!styles) return;
          for (const selector of rule.prelude.children) {
            if (selector.type !== 'Selector' || selector.children.size !== 1) continue;
            const target = selector.children.first;
            if (target?.type !== 'ClassSelector') continue;
            const block = (composeBlocks[`.${target.name}`] ??= {});
            Object.assign(block, styles);
          }
        },
      });
    },
  });
  return { utilities, composeBlocks };
}

function getPublishedStyles(rule: csstree.Rule, content: string) {
  let styles: ComposeBlock | undefined;
  for (const declaration of rule.block.children) {
    if (declaration.type !== 'Declaration') continue;
    const { property, value } = declaration;
    if (!Tokenami.isTokenProperty(property) || !value.loc) continue;
    const { start, end } = value.loc;
    const source = content.slice(start.offset, end.offset);
    const key = Tokenami.stringifyProperty(property);
    styles ??= {};
    styles[key] = source.trim();
  }
  return styles;
}

// Only restore a utility if its exact class occurs in the selector, including :is().
function getPublishedUtilities(rule: csstree.Rule) {
  const utilities: Tokenami.TokenProperty[] = [];
  for (const declaration of rule.block.children) {
    if (declaration.type !== 'Declaration') continue;
    const utility = getPublishedUtility(declaration.value);
    if (!utility) continue;
    const className = Tokenami.propertyClass(utility);
    const selector = csstree.find(
      rule.prelude,
      (node) => node.type === 'ClassSelector' && node.name === className
    );
    if (selector) utilities.push(utility);
  }
  return utilities;
}

// The same var() declaration can serve both utility and component classes,
// so the caller still has to check the selector.
function getPublishedUtility(value: csstree.Declaration['value']) {
  if (value.type !== 'Value' || value.children.size !== 1) return;
  const fn = value.children.first;
  if (fn?.type !== 'Function' || fn.name !== 'var') return;
  const property = fn.children.first;
  const fallback = fn.children.last;
  if (property?.type !== 'Identifier' || !Tokenami.isTokenProperty(property.name)) return;
  if (fallback?.type !== 'Value' || fallback.children.size !== 1) return;
  const keyword = fallback.children.first;
  if (keyword?.type !== 'Identifier' || keyword.name !== 'revert-layer') return;
  return Tokenami.stringifyProperty(property.name as Tokenami.TokenProperty);
}

/* ---------------------------------------------------------------------------------------------- */

export { TokenStore, findUsedTokens };
export type { UsedTokens, ComposeBlocks };
