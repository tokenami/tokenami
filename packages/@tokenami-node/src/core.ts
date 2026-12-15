import * as Tokenami from '@tokenami/config';
import glob from 'fast-glob';
import * as fs from 'fs';
import * as csstree from 'css-tree';
import ts from 'typescript/lib/tsserverlibrary.js';
import { parseFragment } from 'parse5';
import * as pathe from 'pathe';
import * as sheet from './sheet';
import * as utils from './utils';

type Writeable<T> = { -readonly [P in keyof T]: T[P] };
type ComposeBlock = Record<string, string | number>;
type ComposeBlocks = Record<`.${string}`, ComposeBlock>;

interface UsedTokens {
  properties: Tokenami.TokenProperty[];
  values: Tokenami.TokenValue[];
  composeBlocks: ComposeBlocks;
  propertySets: string[][];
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
    let properties: Tokenami.TokenProperty[] = [];
    let values: Tokenami.TokenValue[] = [];
    let composeBlocks: ComposeBlocks = {};
    const propertySets: string[][] = [];

    for (const fileTokens of this.#tokensByFile.values()) {
      propertySets.push(...fileTokens.current.propertySets);
      properties = [...properties, ...fileTokens.current.properties];
      values = [...values, ...fileTokens.current.values];
      composeBlocks = Object.assign(
        {},
        composeBlocks,
        ...fileTokens.prevComposeBlocks,
        fileTokens.current.composeBlocks
      );
    }

    return { properties, values, composeBlocks, propertySets };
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
  const propertySets: string[][] = [];
  const tokens = matchTokens(content, theme);
  const composeBlocks: ComposeBlocks = {};
  const scan = (source: string, scriptKind?: ts.ScriptKind) =>
    Object.assign(composeBlocks, findComposeBlocks(source, propertySets, scriptKind));

  if (/\.css$/i.test(file)) {
    Object.assign(composeBlocks, findSheetComposeBlocks(content, propertySets));
  } else if (/\.vue$/i.test(file) && /<(?:template|script)\b/i.test(content)) {
    // Vue bindings are quoted JavaScript, invisible to the TSX parser.
    // Parse HTML once so comments, script text and attribute values stay separate.
    const nodes = parseFragment(content).childNodes.reverse();
    while (nodes.length) {
      const node = nodes.pop()!;
      if (!('tagName' in node)) continue;
      if (node.tagName === 'script') {
        const lang = node.attrs.find((attr) => attr.name === 'lang')?.value;
        const body = node.childNodes[0];
        if (body && 'value' in body) {
          scan(body.value, lang === 'tsx' || lang === 'jsx' ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
        }
        continue;
      }
      for (const { name, value } of node.attrs) {
        if (value && /^(?:v-|:|@)/.test(name)) scan('(' + value + ')', ts.ScriptKind.TS);
      }
      const children = 'content' in node ? node.content.childNodes : node.childNodes;
      for (let i = children.length - 1; i >= 0; i--) nodes.push(children[i]!);
    }
  } else {
    scan(content);
  }
  return { ...tokens, composeBlocks, propertySets };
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
  propertySets: string[][],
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
        if (styles) result[`.${Tokenami.generateClassName(styles)}`] = styles;
      } else {
        // Include objects passed through variables, variants and component props.
        const keys: string[] = [];
        for (const member of node.properties) {
          if (!ts.isPropertyAssignment(member) || !ts.isStringLiteral(member.name)) continue;
          if (/^--[^-]/.test(member.name.text)) keys.push(member.name.text);
        }
        if (keys.length) propertySets.push(keys);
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

function matchTokens(content: string, theme: Tokenami.Config['theme']) {
  const variableMatches = utils
    .findUniqueTokens(content)
    .filter((match) => match !== Tokenami.gridProperty());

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

function findSheetComposeBlocks(fileContents: string, propertySets: string[][]) {
  const ast = csstree.parse(fileContents);
  const stylesObject: ComposeBlocks = {};
  const utilities = new Map<string, Set<string>>();
  // Invert the generated property rules, including :is() groups. Avoid
  // treating classes in selector conditions or theme styles as utilities.
  function collect(rule: csstree.Rule) {
    const targets = new Set<string>();
    csstree.walk(rule.prelude, {
      enter(node: csstree.CssNode) {
        if (node.type === 'PseudoClassSelector' && node.name !== 'is') return csstree.walk.skip;
        if (node.type === 'ClassSelector' && /^tk-[a-z0-9]+$/.test(node.name))
          targets.add('.' + node.name);
        if (node.type === 'AttributeSelector' && node.name.name === 'style') targets.add('[style]');
      },
    });
    for (const decl of rule.block.children) {
      if (decl.type !== 'Declaration') continue;
      const value = csstree.generate(decl.value);
      const match = /^var\((--.+),\s*revert-layer\)$/.exec(value);
      if (!match) continue;
      const key = Tokenami.stringifyProperty(match[1]!);
      for (const selector of targets) {
        const keys = utilities.get(selector) ?? new Set<string>();
        keys.add(key);
        utilities.set(selector, keys);
      }
    }
  }

  csstree.walk(ast, {
    visit: 'Atrule',
    enter(node) {
      if (
        node.name === 'layer' &&
        node.prelude &&
        csstree.generate(node.prelude) === sheet.LAYERS.BASE
      ) {
        csstree.walk(node, { visit: 'Rule', enter: collect });
      }
      if (
        node.name === 'layer' &&
        node.prelude &&
        csstree.generate(node.prelude) === sheet.LAYERS.COMPONENTS
      ) {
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

  for (const [selector, keys] of utilities) {
    if (!(selector in stylesObject)) propertySets.push([...keys]);
  }
  return stylesObject;
}

export { TokenStore, findUsedTokens };
export type { UsedTokens, ComposeBlocks };
