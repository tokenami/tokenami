import * as Tokenami from '@tokenami/config';
import glob from 'fast-glob';
import * as fs from 'fs';
import * as csstree from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import * as pathe from 'pathe';
import * as sheet from './sheet';
import * as utils from './utils';
import { ComposeMatcher } from './compose-matcher';

type Writeable<T> = { -readonly [P in keyof T]: T[P] };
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
    const tokens = scanFileContent(filePath, content, this.#config.theme, this.#compose);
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

  getTokens(): UsedTokens {
    const utilities = new Set<Tokenami.TokenProperty>();
    const publishedUtilities = new Set<Tokenami.TokenProperty>();
    const properties = new Set<Tokenami.TokenProperty>();
    const values = new Set<Tokenami.TokenValue>();
    const composeBlocks: ComposeBlocks = {};

    for (const { current, prevComposeBlocks } of this.#tokensByFile.values()) {
      for (const key of current.utilities) utilities.add(key);
      for (const key of current.publishedUtilities ?? []) publishedUtilities.add(key);
      for (const key of current.properties) properties.add(key);
      for (const value of current.values) values.add(value);
      Object.assign(composeBlocks, ...prevComposeBlocks, current.composeBlocks);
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

function scanFileContent(
  file: string,
  content: string,
  theme: Tokenami.Config['theme'],
  compose: ComposeMatcher
): UsedTokens {
  const counts = new Map<string, number>();
  for (const key of utils.findTokens(content)) counts.set(key, (counts.get(key) ?? 0) + 1);
  const tokens = matchTokens([...counts.keys()], theme);
  const composeBlocks: ComposeBlocks = {};
  // Utility names come directly from the token scan, even in quoted attributes.
  // Only extracted component defaults require a JavaScript syntax tree.
  if (/\.css$/i.test(file)) {
    if (!content.includes('@layer')) return { ...tokens, utilities: [], composeBlocks };
    const publishedUtilities: Tokenami.TokenProperty[] = [];
    const blocks = findSheetComposeBlocks(content, publishedUtilities);
    // Include keys recovered from published utilities and component declarations.
    const properties = new Set([...tokens.properties, ...publishedUtilities]);
    for (const styles of Object.values(blocks)) {
      for (const key of Object.keys(styles)) properties.add(key as Tokenami.TokenProperty);
    }
    return {
      ...tokens,
      properties: [...properties],
      utilities: [],
      publishedUtilities,
      composeBlocks: blocks,
    };
  } else if (compose.mayContainCall(content)) {
    const scan = (source: string, kind?: ts.ScriptKind) =>
      Object.assign(composeBlocks, findComposeBlocks(source, counts, compose, kind));
    if (!/\.[cm]?[jt]sx?$/i.test(file) && /^\s*(?:<|---)/.test(content))
      scanMarkup(content, compose, scan);
    else scan(content);
  }
  const utilities = tokens.properties.filter((key) => counts.get(key)! > 0);
  return { ...tokens, composeBlocks, utilities };
}

// A TSX parse of an entire template treats <script> bodies and quoted
// bindings as text. The token scan still finds the keys, but without the
// compose call we cannot reproduce the component class or its default values.
// Isolate just the code regions and let TypeScript parse the expressions.
function scanMarkup(
  source: string,
  compose: ComposeMatcher,
  scan: (code: string, kind?: ts.ScriptKind) => void
) {
  const boundary = /<!--|<(script|style)(?=[\s/>])|(?<![=<>!])=\s*(["'])/gi;
  const opening = /^\s*---[ \t]*\r?\n/.exec(source);
  if (opening) {
    const fence = /^---[ \t]*\r?$/gm;
    fence.lastIndex = opening[0].length;
    const end = fence.exec(source);
    if (end) {
      scan(source.slice(opening[0].length, end.index), ts.ScriptKind.TS);
      boundary.lastIndex = fence.lastIndex;
    }
  }

  // Advance past each region once. Never join text from opposite sides of a comment.
  let start = boundary.lastIndex;
  function scanUntil(end: number) {
    const markup = source.slice(start, end);
    if (compose.mayContainCall(markup)) scan(markup);
  }

  let match: RegExpExecArray | null;
  while ((match = boundary.exec(source))) {
    const [, tag, quote] = match;
    if (quote) {
      const end = source.indexOf(quote, boundary.lastIndex);
      if (end < 0) break;
      const value = source.slice(boundary.lastIndex, end);
      boundary.lastIndex = end + 1;
      if (!compose.mayContainCall(value)) continue;
      scanUntil(match.index);
      const code = value
        .replace(/&(?:quot|#34|#x22);/g, '"')
        .replace(/&(?:apos|#39|#x27);/g, "'")
        .replace(/&amp;/g, '&');
      scan('(' + code + ')', ts.ScriptKind.TS);
      start = boundary.lastIndex;
      continue;
    }
    scanUntil(match.index);
    if (tag) {
      const open = tagEnd(source, boundary.lastIndex);
      if (open < 0) return;
      const script = tag.toLowerCase() === 'script';
      const close = script ? /<\/script(?=[\s/>])/gi : /<\/style(?=[\s/>])/gi;
      close.lastIndex = open + 1;
      const end = close.exec(source)?.index ?? source.length;
      if (script) {
        const jsx = /\blang\s*=\s*["'][jt]sx["']/i.test(source.slice(match.index, open));
        scan(source.slice(open + 1, end), jsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
      }
      const last = tagEnd(source, end);
      start = last < 0 ? source.length : last + 1;
    } else {
      const end = source.indexOf('-->', boundary.lastIndex);
      start = end < 0 ? source.length : end + 3;
    }
    boundary.lastIndex = start;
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

function readDirectory(path: string): string[];
function readDirectory(path: string, options: { withFileTypes: true }): fs.Dirent[];
function readDirectory(path: string, options?: { withFileTypes: true }) {
  if (!options) return fs.readdirSync(path).sort();
  return fs
    .readdirSync(path, options)
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
}

async function findSourceFiles(cwd: string, config: Tokenami.Config) {
  const include = config.include as Writeable<typeof config.include>;
  const exclude = config.exclude as Writeable<typeof config.exclude>;
  // First use breaks cascade ties. Walk one directory at a time in name order
  // so async completion cannot reorder siblings. A global sort would also
  // reorder explicit files, glob roots and parent files relative to children.
  return glob.sync(include, {
    cwd,
    ignore: exclude,
    fs: { readdirSync: readDirectory },
  });
}

async function findUsedTokens(cwd: string, config: Tokenami.Config): Promise<UsedTokens> {
  const entries = await findSourceFiles(cwd, config);
  const store = new TokenStore(config);

  entries.forEach((entry) => {
    const fileContent = fs.readFileSync(pathe.join(cwd, entry), 'utf8');
    store.updateFile(entry, fileContent);
  });

  return store.getTokens();
}

function findComposeBlocks(
  content: string,
  counts: Map<string, number>,
  compose: ComposeMatcher,
  scriptKind = ts.ScriptKind.TSX
): ComposeBlocks {
  const sourceFile = ts.createSourceFile(
    'tokenami.tsx',
    content,
    ts.ScriptTarget.Latest,
    true,
    scriptKind
  );
  let result: ComposeBlocks = {};

  function visit(node: ts.Node) {
    const definition = compose.getStyles(node);
    if (definition) {
      const styles = getComposeBlockStyles(definition);
      if (styles) {
        // A key used only in extracted defaults needs no utility selector.
        for (const key in styles) counts.set(key, (counts.get(key) ?? 0) - 1);
        result[`.${Tokenami.generateClassName(styles)}`] = styles;
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return result;
}

function getComposeBlockStyles(node: ts.ObjectLiteralExpression): ComposeBlock | undefined {
  let styles: ComposeBlock | undefined;

  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property)) continue;
    if (!ts.isStringLiteral(property.name) && !ts.isNumericLiteral(property.name)) continue;

    const value = getLiteralValue(property.initializer);
    if (value === undefined) continue;

    styles ??= {};
    styles[property.name.text] = value;
  }

  return styles;
}

function getLiteralValue(node: ts.Expression) {
  if (ts.isStringLiteralLike(node)) return node.text;
  if (ts.isNumericLiteral(node)) return Number(node.text);

  if (
    ts.isPrefixUnaryExpression(node) &&
    node.operator === ts.SyntaxKind.MinusToken &&
    ts.isNumericLiteral(node.operand)
  ) {
    return -Number(node.operand.text);
  }
}

function matchTokens(keys: string[], theme: Tokenami.Config['theme']) {
  const variableMatches = keys.filter((match) => match !== Tokenami.gridProperty());

  const values = variableMatches.flatMap((match) => {
    const valueProperty = Tokenami.TokenValue.safeParse(`var(${match})`);
    if (!valueProperty.success) return [];
    const themeValues = utils.getThemeValuesByThemeMode(valueProperty.output, theme);
    return Object.entries(themeValues).length ? [valueProperty.output] : [];
  });

  const properties = variableMatches.flatMap((match) => {
    const tokenProperty = Tokenami.TokenProperty.safeParse(match);
    const isValue = (values as string[]).includes(`var(${match})`);
    if (isValue || !tokenProperty.success) return [];
    return tokenProperty.output;
  });

  return { properties, values };
}

// The same var() declaration can serve both utility and component classes.
// Only restore a utility if its exact class occurs in the selector, including :is().
function getPublishedUtility(value: csstree.Declaration['value']) {
  if (value.type !== 'Value' || value.children.size !== 1) return;
  const fn = value.children.first;
  if (fn?.type !== 'Function' || fn.name !== 'var') return;
  const property = fn.children.first;
  const fallback = fn.children.last;
  if (property?.type !== 'Identifier' || !property.name.startsWith('--')) return;
  if (fallback?.type !== 'Value' || fallback.children.size !== 1) return;
  const keyword = fallback.children.first;
  if (keyword?.type !== 'Identifier' || keyword.name !== 'revert-layer') return;
  return Tokenami.stringifyProperty(property.name as Tokenami.TokenProperty);
}

function findSheetComposeBlocks(fileContents: string, utilities: Tokenami.TokenProperty[]) {
  // Parse var() even in custom property utilities. Keep the original source
  // for component values so re-importing a sheet preserves their token spacing.
  const ast = csstree.parse(fileContents, { parseCustomProperty: true, positions: true });
  const blocks: ComposeBlocks = {};
  csstree.walk(ast, {
    visit: 'Atrule',
    enter(node) {
      if (node.name !== 'layer' || !node.prelude || !node.block) return;
      const layer = csstree.generate(node.prelude);
      if (layer !== sheet.LAYERS.BASE && layer !== sheet.LAYERS.COMPONENTS) return;
      csstree.walk(node.block, {
        visit: 'Rule',
        enter(rule) {
          if (rule.prelude.type !== 'SelectorList') return;
          if (layer === sheet.LAYERS.BASE) {
            for (const decl of rule.block.children) {
              if (decl.type !== 'Declaration') continue;
              const key = getPublishedUtility(decl.value);
              if (!key) continue;
              const id = Tokenami.propertyClass(key);
              const matches = csstree.find(
                rule.prelude,
                (n) => n.type === 'ClassSelector' && n.name === id
              );
              if (matches) utilities.push(key);
            }
            return;
          }

          // tkc groups identical declarations across components. A single class
          // can receive its defaults from several different selector lists.
          const styles: ComposeBlock = {};
          for (const decl of rule.block.children) {
            if (decl.type !== 'Declaration' || !decl.property.startsWith('--')) continue;
            const { start, end } = decl.value.loc!;
            styles[Tokenami.stringifyProperty(decl.property)] = fileContents
              .slice(start.offset, end.offset)
              .trim();
          }
          if (!Object.keys(styles).length) return;
          for (const selector of rule.prelude.children) {
            if (selector.type !== 'Selector' || selector.children.size !== 1) continue;
            const target = selector.children.first;
            if (target?.type !== 'ClassSelector') continue;
            Object.assign((blocks[`.${target.name}`] ??= {}), styles);
          }
        },
      });
    },
  });
  return blocks;
}

export { TokenStore, findSourceFiles, findUsedTokens };
export type { UsedTokens, ComposeBlocks };
