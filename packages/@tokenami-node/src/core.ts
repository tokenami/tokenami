import * as Tokenami from '@tokenami/config';
import glob from 'fast-glob';
import * as fs from 'fs';
import * as csstree from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import * as pathe from 'pathe';
import * as sheet from './sheet';
import * as utils from './utils';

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
  #tokensByFile = new Map<string, FileTokens>();

  constructor(config: Tokenami.Config) {
    this.#config = config;
  }

  updateConfig(config: Tokenami.Config) {
    this.#config = config;
  }

  getConfig() {
    return this.#config;
  }

  updateFile(filePath: string, content: string, options?: { mode?: 'hmr' | 'build' }) {
    const tokens = scanFileContent(filePath, content, this.#config.theme);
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
  theme: Tokenami.Config['theme']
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
    // Escaped arbitrary selectors aren't visible to the plain source scanner.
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
  } else if (content.includes('compose')) {
    const scan = (source: string, kind?: ts.ScriptKind) =>
      Object.assign(composeBlocks, findComposeBlocks(source, counts, kind));
    if (!/\.[cm]?[jt]sx?$/i.test(file) && /^\s*(?:<|---)/.test(content)) scanMarkup(content, scan);
    else scan(content);
  }
  const utilities = tokens.properties.filter((key) => counts.get(key)! > 0);
  return { ...tokens, composeBlocks, utilities };
}

// Keep JavaScript parsing in TypeScript. Only separate the regions that TSX
// treats as text (script bodies and quoted bindings) from brace expressions.
function scanMarkup(source: string, scan: (code: string, kind?: ts.ScriptKind) => void) {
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
    if (markup.includes('compose')) scan(markup);
  }

  let match: RegExpExecArray | null;
  while ((match = boundary.exec(source))) {
    const [, tag, quote] = match;
    if (quote) {
      const end = source.indexOf(quote, boundary.lastIndex);
      if (end < 0) break;
      const value = source.slice(boundary.lastIndex, end);
      boundary.lastIndex = end + 1;
      if (!value.includes('compose')) continue;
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

async function findUsedTokens(cwd: string, config: Tokenami.Config): Promise<UsedTokens> {
  const include = config.include as Writeable<typeof config.include>;
  const exclude = config.exclude as Writeable<typeof config.exclude>;
  const entries = await glob(include, { cwd, onlyFiles: true, stats: false, ignore: exclude });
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
    if (ts.isObjectLiteralExpression(node)) {
      // Ignore TypeScript wrappers around a static component definition.
      let arg: ts.Node = node;
      while (
        ts.isAsExpression(arg.parent) ||
        ts.isParenthesizedExpression(arg.parent) ||
        ts.isSatisfiesExpression(arg.parent)
      )
        arg = arg.parent;
      if (isComposeCall(arg.parent) && arg.parent.arguments[0] === arg) {
        // Only the base is extracted. Continue visiting variant objects below.
        const styles = getComposeBlockStyles(node);
        if (styles) {
          // A key used only in extracted defaults needs no utility selector.
          for (const key in styles) counts.set(key, (counts.get(key) ?? 0) - 1);
          result[`.${Tokenami.generateClassName(styles)}`] = styles;
        }
      }
    }

    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return result;
}

function isComposeCall(node: ts.Node): node is ts.CallExpression {
  if (!ts.isCallExpression(node)) return false;
  if (!ts.isPropertyAccessExpression(node.expression)) return false;

  return (
    ts.isIdentifier(node.expression.expression) &&
    node.expression.expression.text === 'css' &&
    node.expression.name.text === 'compose'
  );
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
  if (ts.isStringLiteral(node)) return node.text;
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

function findSheetComposeBlocks(fileContents: string, utilities: Tokenami.TokenProperty[]) {
  const ast = csstree.parse(fileContents);
  const stylesObject: ComposeBlocks = {};
  csstree.walk(ast, {
    visit: 'Atrule',
    enter(node) {
      if (node.name !== 'layer' || !node.prelude) return;
      const layer = csstree.generate(node.prelude);
      if (layer === sheet.LAYERS.BASE) {
        // A published component can share its declaration with a utility.
        csstree.walk(node, {
          visit: 'Rule',
          enter(rule) {
            const selector = csstree.generate(rule.prelude);
            for (const decl of rule.block.children) {
              if (decl.type !== 'Declaration') continue;
              const match = /^var\((--.+),\s*revert-layer\)$/.exec(csstree.generate(decl.value));
              if (!match) continue;
              const key = Tokenami.stringifyProperty(match[1]!);
              const id = Tokenami.propertyClass(key);
              if (selector.match(new RegExp('\\.' + id + '(?![\\w-])')))
                utilities.push(key as Tokenami.TokenProperty);
            }
          },
        });
      }
      if (layer === sheet.LAYERS.COMPONENTS) {
        csstree.walk(node, {
          visit: 'Rule',
          enter(ruleNode) {
            if (!ruleNode.prelude || !ruleNode.block) return;
            const selector = csstree.generate(ruleNode.prelude).trim();
            let styles: ComposeBlock = {};

            csstree.walk(ruleNode.block, {
              visit: 'Declaration',
              enter(declNode) {
                const escapedProperty = declNode.property.trim();
                const property = Tokenami.stringifyProperty(escapedProperty);
                const value = csstree.generate(declNode.value).trim();
                // A native keyword and its local reset describe one composed property.
                if (!property.startsWith('--')) {
                  const fallback =
                    /^var\(--.+,\s*(inherit|initial|unset|revert|revert-layer)\)$/.exec(value);
                  styles['--' + property] = fallback?.[1] ?? value;
                } else if (!(property in styles)) styles[property] = value;
              },
            });

            for (const target of selector.split(',')) {
              const key = target.trim() as `.${string}`;
              stylesObject[key] = { ...stylesObject[key], ...styles };
            }
          },
        });
      }
    },
  });

  return stylesObject;
}

export { TokenStore, findUsedTokens };
export type { UsedTokens, ComposeBlocks };
