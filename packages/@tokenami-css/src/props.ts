import * as Tokenami from '@tokenami/config';
import type { TokenamiProperties } from 'tokenami';
import {
  CacheNode,
  createResolver,
  getProperties,
  type CreateCssOptions,
  type TokenamiCSS,
  type TokenamiOverride,
  type VariantsConfig,
  type Variants as Selection,
} from './css';

type ClassProp = 'className' | 'class';
type Props = { className?: string; class?: string; style: TokenamiCSS };
type Options<K extends ClassProp> = CreateCssOptions & {
  /** Use the same setting as the CLI's --hybrid flag. */
  hybrid?: boolean;
  /** The framework's element attribute, defaulting to className. */
  classProp?: K;
};
type ForwardedProps<K extends ClassProp> = {
  style?: TokenamiOverride;
} & Partial<Record<K, string | null | false>>;
type ComposedProps<P, K extends ClassProp> = P extends unknown
  ? Omit<P, K | 'style'> & Pick<Props, K | 'style'>
  : never;
type ComponentArgs<T, P> = keyof T extends never
  ? [props?: P] | [variants: Record<string, never> | undefined, props: P]
  : [variants?: Selection<T>, props?: P];
type Composition<T, K extends ClassProp> = {
  <P extends object = {}>(...args: ComponentArgs<T, P & ForwardedProps<K>>): ComposedProps<P, K>;
  style(variants?: Selection<T>, ...overrides: TokenamiOverride[]): TokenamiCSS;
};
type Input<T> = TokenamiProperties & {
  includes?: (Composition<any, ClassProp> | Composition<unknown, ClassProp> | TokenamiCSS)[];
  variants?: VariantsConfig<T>;
};

export type Variants<T> = T extends Composition<infer V, ClassProp> ? Selection<V> : {};
export type { TokenamiStyle, TokenValue, TokenamiProperties, TokenamiCSS } from './index';

type Source = TokenamiOverride | (() => TokenamiCSS);
type PropertySet = { id: string; keys?: string[] };

// Design system and app copies must agree on how to identify forwarded groups.
type Entry = { props: Props; sets: PropertySet[] };
type PropsRuntime = {
  hybrid: boolean;
  cache: WeakMap<object, Entry>;
  composedStyles: WeakMap<object, Record<string, unknown>>;
};
const runtime: PropsRuntime = ((globalThis as any)[Symbol.for('@tokenami/css/props')] ??= {
  hybrid: false,
  cache: new WeakMap(),
  composedStyles: new WeakMap(),
});

export function createCss<K extends ClassProp = 'className'>(
  config: Pick<Tokenami.Config, 'aliases'>,
  options?: Options<K>
) {
  if (options?.hybrid !== undefined && options.hybrid !== runtime.hybrid) {
    runtime.hybrid = options.hybrid;
    runtime.cache = new WeakMap();
  }
  const { memoizeStyles } = createResolver(
    config,
    options,
    (input) => runtime.cache.get(input)?.sets,
    runtime.composedStyles
  );
  const resolve = memoizeStyles();
  const classProp = options?.classProp ?? 'className';

  function project(
    result: TokenamiCSS,
    inputs: Source[],
    overrides?: TokenamiOverride[],
    component?: PropertySet
  ): Props {
    const { cache, hybrid } = runtime;
    const cached = cache.get(result);
    if (cached) return cached.props;

    const sets: PropertySet[] = component ? [component] : [];
    for (let input of overrides?.length ? inputs.concat(overrides) : inputs) {
      if (!input) continue;
      if (typeof input === 'function') input = input();
      // Preserve the original groups when a component forwards css.style(...).
      const forwarded = cache.get(input);
      if (forwarded) {
        sets.push(...forwarded.sets);
        continue;
      }
      const names = new Set<string>();
      for (const key in input) {
        const properties = getProperties(key);
        if (!properties) continue;
        for (const [property, base] of properties) {
          if (hybrid && Tokenami.inheritedProperties.has(base.slice(2))) continue;
          names.add(property);
        }
      }
      if (!names.size) continue;
      const keys = [...names];
      sets.push({ id: Tokenami.propertySetClass(Tokenami.propertySetKey(keys)), keys });
    }

    const ids = new Set<string>();
    const values: Record<string, unknown> = result;
    let style = values;
    for (const { id, keys } of sets) {
      if (keys && !keys.some((key) => values[key] != null && values[key] !== '')) continue;
      ids.add(id);
      if (!keys) continue;
      for (const key of keys) {
        // Prevent a removed longhand from inheriting an ancestor's variable.
        if (values[key] == null || values[key] === '') {
          if (style === values) style = { ...values };
          style[key] = 'initial';
        }
      }
    }
    const props: Props = { style: style as TokenamiCSS };
    if (ids.size) props[classProp] = [...ids].join(' ');
    const entry = { props, sets };
    cache.set(result, entry);
    if (style !== values) cache.set(style, entry);
    return props;
  }

  function css(...styles: TokenamiOverride[]): Pick<Props, K | 'style'> {
    return project(resolve(...styles), styles);
  }

  function style(...styles: TokenamiOverride[]) {
    const result = resolve(...styles);
    project(result, styles);
    return result;
  }

  function compose<T>(input: Input<T>): Composition<T, K> {
    const { variants, includes = [], ...defaults } = input;
    const hasVariants = variants && Object.keys(variants).length;
    // Match the CLI once per definition. The resolver uses the defaults to
    // mask overridden longhands without putting the values back inline.
    const base = {} as TokenamiCSS;
    const componentClass = Object.keys(defaults).length
      ? { id: Tokenami.generateClassName(defaults) }
      : undefined;
    if (componentClass) runtime.composedStyles.set(base, defaults);
    const cache = new CacheNode<{ style: typeof resolve; inputs: Source[] }>();

    function select(selected?: Selection<T>) {
      const node = cache.walk(selected, true);
      if (node.result) return node.result;
      const inputs: Source[] = includes.map((item) =>
        typeof item === 'function' ? () => item.style(selected) : item
      );
      if (componentClass) inputs.push(base);
      for (const key in selected) {
        const group = variants?.[key as keyof T];
        const value = group?.[selected[key] as keyof typeof group];
        if (value) inputs.push(value);
      }
      const style = memoizeStyles(inputs);
      return (node.result = { style, inputs });
    }

    function run(selected: Selection<T> | undefined, ...overrides: TokenamiOverride[]) {
      const { style, inputs } = select(selected);
      return project(style(...overrides), inputs, overrides, componentClass);
    }

    function component<P extends object = {}>(
      ...args: ComponentArgs<T, P & ForwardedProps<K>>
    ): ComposedProps<P, K>;
    function component(selected?: Selection<T>, props?: ForwardedProps<ClassProp>) {
      // Never pass arbitrary element props through the variant cache.
      if (!hasVariants) {
        props ??= selected as ForwardedProps<ClassProp>;
        selected = undefined;
      }
      if (!props) return run(selected);

      // Only style resolution is cached. Never retain the caller's other props.
      const forwarded = { ...props };
      const override = forwarded.style;
      const resolved = override ? run(selected, override) : run(selected);
      let external = forwarded[classProp];
      // A forwarded result already carries the classes for its style groups.
      if (override && external) {
        const previous = runtime.cache.get(override)?.props[classProp];
        if (previous === external) external = undefined;
        else if (previous && external.startsWith(previous + ' ')) {
          external = external.slice(previous.length + 1);
        }
      }
      const generated = resolved[classProp];
      if (external || generated || classProp in forwarded) {
        forwarded[classProp] = external
          ? generated
            ? generated + ' ' + external
            : external
          : generated;
      }
      forwarded.style = resolved.style;
      return forwarded;
    }
    component.style = (selected?: Selection<T>, ...overrides: TokenamiOverride[]) =>
      run(selected, ...overrides).style;
    return component;
  }

  return Object.assign(css, { style, compose });
}
