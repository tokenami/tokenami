# v0.0.110 (Tue Dec 29 2026)

### Release Notes

#### Warn when a Tokenami config runs in the browser ([#640](https://github.com/tokenami/tokenami/pull/640))

Added a development warning when a Tokenami config runs in the browser.

#### Fix stale CSS after a save in watch mode ([#639](https://github.com/tokenami/tokenami/pull/639))

Fixed `tokenami --watch` sometimes leaving CSS out of date after a save.

#### Fix grid styles when the root theme selector is an array ([#634](https://github.com/tokenami/tokenami/pull/634))

Fixed invalid CSS when `grid` is set and `themeSelector` returns an array for `root`.

#### Split stylesheets with `split` ([#625](https://github.com/tokenami/tokenami/pull/625))

Use `split` to generate extra stylesheets for parts of your app.

```ts
split: [{ include: ['src/dashboard/**'], output: 'styles/dashboard.css' }],
```

#### Set the stylesheet path with `output` in Tokenami configs ([#632](https://github.com/tokenami/tokenami/pull/632))

**Breaking change** — `output` in your Tokenami config replaces the CLI's `--output` flag and the Vite plugin's `output` option.

```ts
createConfig({ include: ['./src/**/*.{ts,tsx}'], output: 'public/tokenami.css', system });
```

**AI migration prompt**

```text
Move the path from tokenami -o/--output or tokenami.vite({ output }) to a
top-level output in tokenami.config, then remove the flag or option. If no
path was set, use public/tokenami.css for the CLI or tokenami.css for Vite.
Regenerate the CSS and check its imports still resolve.
```

#### Move design settings into `system` in Tokenami configs ([#628](https://github.com/tokenami/tokenami/pull/628))

**Breaking change** — design settings now live in `system`, so apps can reuse a design system without its project settings.

```ts
createConfig({ include: ['./src/**/*.{ts,tsx}'], system: designSystem().system });
```

**AI migration prompt**

```text
In every tokenami.config, move theme, themeSelector, grid, globalStyles,
keyframes, queries, selectors, aliases, properties and customProperties into
system. Replace ...designSystem() with system: designSystem().system, or spread
it inside system when overriding. Keep include, exclude, composeFunctions and
strict at the top level, adding any that were inherited from the design system.
Run tokenami check and type checks.
```

#### Include every used keyframe in the generated CSS ([#631](https://github.com/tokenami/tokenami/pull/631))

Fixed missing keyframes when a theme value references another theme value, or when global styles use them directly.

#### [css] Resolve variants in definition order and bound the selection cache ([#621](https://github.com/tokenami/tokenami/pull/621))

**Breaking change** — When selected variants set the same property, the variant defined last in `css.compose()` now wins regardless of the order callers pass props. Explicit style overrides still apply last.

**AI migration prompt**

```text
Migrate this project's Tokenami components to definition-order variant
precedence while preserving the intended appearance.

1. Find css.compose() variants that can be active together and set
   overlapping styles, including aliases and shorthand properties.
2. Check calls and prop spreads for combinations that previously relied
   on selection order. Leave unaffected components alone.
3. If one variant should always win, define it last. If precedence varies
   by caller, use an explicit style override for the exceptional case.
   Reordering props at the call site no longer changes the result.
4. Test affected combinations with props in both orders. Verify that
   explicit caller overrides still win.

Run typechecks and tests, then compare the affected UI states.
```

#### [css] Make component classes locale independent and distinguish numeric values ([#616](https://github.com/tokenami/tokenami/pull/616))

**Breaking change** — Generated class names for `css.compose()` defaults have changed. Upgrade the CLI and runtime together and rebuild any distributed stylesheets. Existing component calls can stay as they are.

**AI migration prompt**

```text
Migrate this project to Tokenami's new generated component class names.

1. Identify apps and shared design systems that generate or ship Tokenami
   CSS. Upgrade their Tokenami packages together, including tokenami and
   @tokenami/css.
2. Rebuild shared design systems and regenerate their CSS before rebuilding
   consuming apps. Use the project's existing build scripts.
3. Check for hard-coded generated class names in selectors and tests.
   Prefer stable project-owned selectors. Leave css.compose() calls intact.
4. Verify that the server and browser render matching class names and
   that the rebuilt CSS supplies the expected component defaults.

Run typechecks and tests. Flag any externally published design system
that still needs a compatible release before deployment.
```

#### Rename `responsive` to `queries` in Tokenami configs ([#590](https://github.com/tokenami/tokenami/pull/590))

**Breaking change** — Rename `responsive` to `queries` in your Tokenami config. The old key is no longer supported.

```diff
- responsive: {
+ queries: {
    md: '@media (min-width: 700px)',
  },
```

---

#### 💥 Breaking Change

- Set the stylesheet path with `output` in Tokenami configs [#632](https://github.com/tokenami/tokenami/pull/632) ([@jjenzz](https://github.com/jjenzz))
- Move design settings into `system` in Tokenami configs [#628](https://github.com/tokenami/tokenami/pull/628) ([@jjenzz](https://github.com/jjenzz))
- [css] Resolve variants in definition order and bound the selection cache [#621](https://github.com/tokenami/tokenami/pull/621) ([@jjenzz](https://github.com/jjenzz))
- [css] Make component classes locale independent and distinguish numeric values [#616](https://github.com/tokenami/tokenami/pull/616) ([@jjenzz](https://github.com/jjenzz))
- Rename `responsive` to `queries` in Tokenami configs [#590](https://github.com/tokenami/tokenami/pull/590) ([@jjenzz](https://github.com/jjenzz))
- Give arbitrary selectors priority over named selectors at the same breakpoint [#582](https://github.com/tokenami/tokenami/pull/582) ([@jjenzz](https://github.com/jjenzz))

#### 🚀 Enhancement

- Warn when a Tokenami config runs in the browser [#640](https://github.com/tokenami/tokenami/pull/640) ([@jjenzz](https://github.com/jjenzz))
- Split stylesheets with `split` [#625](https://github.com/tokenami/tokenami/pull/625) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Respect Tokenami’s include and exclude patterns [#624](https://github.com/tokenami/tokenami/pull/624) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Remove duplicate missing-token errors in strict css() calls [#615](https://github.com/tokenami/tokenami/pull/615) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Keep one actionable error for missing tokens [#611](https://github.com/tokenami/tokenami/pull/611) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Use the editor’s TypeScript instance [#594](https://github.com/tokenami/tokenami/pull/594) ([@jjenzz](https://github.com/jjenzz))
- Allow percentage word spacing in CSS diagnostics [#592](https://github.com/tokenami/tokenami/pull/592) ([@jjenzz](https://github.com/jjenzz))
- Name the css.compose input in variant-free diagnostics [#591](https://github.com/tokenami/tokenami/pull/591) ([@jjenzz](https://github.com/jjenzz))
- Warn about repeated arbitrary selectors in the editor and tokenami check [#588](https://github.com/tokenami/tokenami/pull/588) ([@jjenzz](https://github.com/jjenzz))
- Support tokenami-ignore-next-line and document reusable relationship selectors [#587](https://github.com/tokenami/tokenami/pull/587) ([@jjenzz](https://github.com/jjenzz))
- Suggest alphabetical selector conditions to reduce duplicate CSS [#580](https://github.com/tokenami/tokenami/pull/580) ([@jjenzz](https://github.com/jjenzz))
- Require named selectors when arbitrary selectors match [#578](https://github.com/tokenami/tokenami/pull/578) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- Fix stale CSS after a save in watch mode [#639](https://github.com/tokenami/tokenami/pull/639) ([@jjenzz](https://github.com/jjenzz))
- Fix grid styles when the root theme selector is an array [#634](https://github.com/tokenami/tokenami/pull/634) ([@jjenzz](https://github.com/jjenzz))
- Include every used keyframe in the generated CSS [#631](https://github.com/tokenami/tokenami/pull/631) ([@jjenzz](https://github.com/jjenzz))
- [css] Preserve longhands across optional shorthands and forwarding [#617](https://github.com/tokenami/tokenami/pull/617) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Recover when a broken config import is fixed [#608](https://github.com/tokenami/tokenami/pull/608) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Restore completions at the end of unquoted keys [#607](https://github.com/tokenami/tokenami/pull/607) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Count repeated arbitrary selectors per use in the editor [#602](https://github.com/tokenami/tokenami/pull/602) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Validate query prefixes on arbitrary selectors and ignore unrelated keys [#596](https://github.com/tokenami/tokenami/pull/596) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Check every compose variant and accept static template literals [#595](https://github.com/tokenami/tokenami/pull/595) ([@jjenzz](https://github.com/jjenzz))
- Reload config dependencies in the editor and CLI watch mode [#604](https://github.com/tokenami/tokenami/pull/604) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Recover when a Tokenami config is missing, broken or recreated [#603](https://github.com/tokenami/tokenami/pull/603) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Keep same-named token suggestions from different scales [#600](https://github.com/tokenami/tokenami/pull/600) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Fix arbitrary selector snippets and search across property words [#599](https://github.com/tokenami/tokenami/pull/599) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Replace only the literal under the cursor in Tokenami completions [#598](https://github.com/tokenami/tokenami/pull/598) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- Upgrade lerna to v10 [#638](https://github.com/tokenami/tokenami/pull/638) ([@jjenzz](https://github.com/jjenzz))
- Upgrade vitest to v5 [#637](https://github.com/tokenami/tokenami/pull/637) ([@jjenzz](https://github.com/jjenzz))
- Upgrade packages with critical and high security alerts [#636](https://github.com/tokenami/tokenami/pull/636) ([@jjenzz](https://github.com/jjenzz))
- Upgrade GitHub Actions to Node 24 [#635](https://github.com/tokenami/tokenami/pull/635) ([@jjenzz](https://github.com/jjenzz))
- [node] Apply code guidelines [#633](https://github.com/tokenami/tokenami/pull/633) ([@jjenzz](https://github.com/jjenzz))
- Format code on commit and check it in CI [#627](https://github.com/tokenami/tokenami/pull/627) ([@jjenzz](https://github.com/jjenzz))
- [css] Settle component arguments once and tighten internal types [#626](https://github.com/tokenami/tokenami/pull/626) ([@jjenzz](https://github.com/jjenzz))
- [css] Simplify style resolution and assert complete inline output [#618](https://github.com/tokenami/tokenami/pull/618) ([@jjenzz](https://github.com/jjenzz))
- [cli] Split the working directory test to avoid CI timeouts [#622](https://github.com/tokenami/tokenami/pull/622) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Check diagnostic ranges and separate declaration tests [#614](https://github.com/tokenami/tokenami/pull/614) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Check editor diagnostics and service shutdown [#613](https://github.com/tokenami/tokenami/pull/613) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Cover token matching, reference spans and quick fixes [#612](https://github.com/tokenami/tokenami/pull/612) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Return text for combined variant completions [#610](https://github.com/tokenami/tokenami/pull/610) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Dispose test projects and use the configured file path [#609](https://github.com/tokenami/tokenami/pull/609) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] Let each check describe its quick fix [#606](https://github.com/tokenami/tokenami/pull/606) ([@jjenzz](https://github.com/jjenzz))
- Share property scale rules across theme diagnostics [#593](https://github.com/tokenami/tokenami/pull/593) ([@jjenzz](https://github.com/jjenzz))
- Skip Size Limit for PRs unrelated to the CSS bundle [#583](https://github.com/tokenami/tokenami/pull/583) ([@jjenzz](https://github.com/jjenzz))

#### 🏎 Performance

- [css] Cut the runtime from 3.36 kB to 2.84 kB gzipped [#623](https://github.com/tokenami/tokenami/pull/623) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- [docs] Share one code highlight and remove its left border [#630](https://github.com/tokenami/tokenami/pull/630) ([@jjenzz](https://github.com/jjenzz))
- [docs] Spread design system aliases last in the docs and examples [#619](https://github.com/tokenami/tokenami/pull/619) ([@jjenzz](https://github.com/jjenzz))
- Use the current config export in the homepage guardrails demo [#585](https://github.com/tokenami/tokenami/pull/585) ([@jjenzz](https://github.com/jjenzz))
- Guide agents through building and checking Tokenami design systems [#589](https://github.com/tokenami/tokenami/pull/589) ([@jjenzz](https://github.com/jjenzz))
- Explain when to use named and arbitrary selectors [#586](https://github.com/tokenami/tokenami/pull/586) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.109 (Mon Dec 21 2026)

### Release Notes

#### Speed up `tokenami check` by using Tokenami’s include and exclude patterns ([#570](https://github.com/tokenami/tokenami/pull/570))

When upgrading, add any missing source directories to `include` and check that `exclude` doesn’t filter them out. For example, if your app in `src/` imports components from `shared/`, include both directories:

```ts
include: ['./src/**/*.{ts,tsx}', './shared/**/*.{ts,tsx}'],
```

Run `tokenami check` from the project root and verify the reported file count. Patterns resolve from the working directory even when you pass `--config`.

---

#### 🚀 Enhancement

- Report authored references to private Tokenami variables [#574](https://github.com/tokenami/tokenami/pull/574) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- Exclude node_modules from `tokenami check` and its source count [#577](https://github.com/tokenami/tokenami/pull/577) ([@jjenzz](https://github.com/jjenzz))
- Fail `tokenami check` when it checks no source files and report totals [#576](https://github.com/tokenami/tokenami/pull/576) ([@jjenzz](https://github.com/jjenzz))
- Stabilize CSS generation and prevent Lightning CSS from dropping declarations [#571](https://github.com/tokenami/tokenami/pull/571) ([@jjenzz](https://github.com/jjenzz))
- Emit theme tokens referenced only by global styles [#573](https://github.com/tokenami/tokenami/pull/573) ([@jjenzz](https://github.com/jjenzz))

#### 🏎 Performance

- Speed up `tokenami check` by using Tokenami’s include and exclude patterns [#570](https://github.com/tokenami/tokenami/pull/570) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- Document responsive custom properties in theme tokens [#575](https://github.com/tokenami/tokenami/pull/575) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.108 (Sun Dec 20 2026)

#### 🚀 Enhancement

- Offer Quick Fixes for misspelt theme tokens and demo them in Guardrails [#569](https://github.com/tokenami/tokenami/pull/569) ([@jjenzz](https://github.com/jjenzz))
- Show the default compose function in generated configs [#565](https://github.com/tokenami/tokenami/pull/565) ([@jjenzz](https://github.com/jjenzz))
- Use “Unknown theme token” in editor and CLI errors [#567](https://github.com/tokenami/tokenami/pull/567) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- Update deprecated VS Code TypeScript settings [#566](https://github.com/tokenami/tokenami/pull/566) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- Demo IntelliSense and theme token checks on docs homepage [#568](https://github.com/tokenami/tokenami/pull/568) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.107 (Sun Dec 20 2026)

#### 💥 Breaking Change

- Fix arbitrary selector styles across SSR, hydration and client updates [#553](https://github.com/tokenami/tokenami/pull/553) ([@jjenzz](https://github.com/jjenzz))

#### 🚀 Enhancement

- Forward native style objects without requiring TokenamiStyle [#564](https://github.com/tokenami/tokenami/pull/564) ([@jjenzz](https://github.com/jjenzz))
- Suggest a matching theme token for one-off values [#561](https://github.com/tokenami/tokenami/pull/561) ([@jjenzz](https://github.com/jjenzz))
- Validate static CSS values in the editor and tokenami check [#559](https://github.com/tokenami/tokenami/pull/559) ([@jjenzz](https://github.com/jjenzz))
- Catch invalid theme token references even in loose mode [#560](https://github.com/tokenami/tokenami/pull/560) ([@jjenzz](https://github.com/jjenzz))
- Order arbitrary selectors by specificity [#557](https://github.com/tokenami/tokenami/pull/557) ([@jjenzz](https://github.com/jjenzz))
- Report diagnostics across all files in tokenami check [#551](https://github.com/tokenami/tokenami/pull/551) ([@jjenzz](https://github.com/jjenzz))
- Enable strict mode by default in generated Tokenami configs [#554](https://github.com/tokenami/tokenami/pull/554) ([@jjenzz](https://github.com/jjenzz))
- Support custom compose function names in extraction and diagnostics [#552](https://github.com/tokenami/tokenami/pull/552) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- Preserve app aliases when design systems load and refresh them on Vite HMR [#556](https://github.com/tokenami/tokenami/pull/556) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- Share property parsing across Tokenami diagnostics [#563](https://github.com/tokenami/tokenami/pull/563) ([@jjenzz](https://github.com/jjenzz))
- Revert strict mode by default in generated configs [#558](https://github.com/tokenami/tokenami/pull/558) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- Clarify how named selector specificity works [#562](https://github.com/tokenami/tokenami/pull/562) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.106 (Sat Dec 19 2026)

#### 🚀 Enhancement

- Suggest theme CSS variables in Tokenami config values [#550](https://github.com/tokenami/tokenami/pull/550) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- Require tokenami.env.d.ts and report its absence on the config export [#549](https://github.com/tokenami/tokenami/pull/549) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- Use the official Tokenami design system on the docs homepage [#548](https://github.com/tokenami/tokenami/pull/548) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.105 (Sat Dec 19 2026)

### Release Notes

#### Improve tree shaking when importing Tokenami aliases ([#546](https://github.com/tokenami/tokenami/pull/546))

**Breaking change** — `tokenami.config` and `@tokenami/ds` now export config functions so apps can import aliases without bundling the full theme.

**AI migration prompt**

```text
Migrate this project using the updated Tokenami README.
https://github.com/tokenami/tokenami/blob/main/README.md

1. Upgrade all Tokenami packages together.
2. Make each tokenami.config export a synchronous function returning
   createConfig(...), preserving settings and module format.
3. Use ReturnType<typeof config> in type declarations and call config()
   wherever the full config is needed.
4. Import the default from @tokenami/ds as dsConfig and call it once
   inside the config function, e.g. ...dsConfig().
5. Merge named design system aliases with local overrides, export the
   result as aliases and use satisfies Aliases from @tokenami/css in TS.
6. Share aliases between createConfig and createCss({ aliases }, options)
   or use createCss(null, options), preserving existing options.
7. Apply the same export pattern to shared design systems and update
   their consumers.

Regenerate CSS, run type checks and tests, and verify the UI is unchanged.
```

#### Shorten the css.compose() class prefix to t- ([#544](https://github.com/tokenami/tokenami/pull/544))

Rebuild your stylesheet with the matching Tokenami CLI or plugin when updating `@tokenami/css`. If you publish a design system, rebuild its stylesheet too.

---

#### 💥 Breaking Change

- Improve tree shaking when importing Tokenami aliases [#546](https://github.com/tokenami/tokenami/pull/546) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- Explain incompatible css.compose() includes in development [#542](https://github.com/tokenami/tokenami/pull/542) ([@jjenzz](https://github.com/jjenzz))
- Fix colliding arbitrary child selectors in WebKit [#541](https://github.com/tokenami/tokenami/pull/541) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- Use example-design-system package in next-js example [#523](https://github.com/tokenami/tokenami/pull/523) ([@jjenzz](https://github.com/jjenzz))
- Update Discord announcements when release notes change [#547](https://github.com/tokenami/tokenami/pull/547) ([@jjenzz](https://github.com/jjenzz))

#### 🏎 Performance

- Shorten the css.compose() class prefix to t- [#544](https://github.com/tokenami/tokenami/pull/544) ([@jjenzz](https://github.com/jjenzz))
- Reduce style recalculation by scoping theme tokens to their inputs [#540](https://github.com/tokenami/tokenami/pull/540) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- Simplify homepage styles and share demo headers [#545](https://github.com/tokenami/tokenami/pull/545) ([@jjenzz](https://github.com/jjenzz))
- Clarify how to load Tokenami design system stylesheets [#543](https://github.com/tokenami/tokenami/pull/543) ([@jjenzz](https://github.com/jjenzz))
- Unify docs code panels and clarify the specificity demo [#539](https://github.com/tokenami/tokenami/pull/539) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.104 (Sat Dec 19 2026)

### Release Notes

#### Redesign css() and css.compose() for utility classes and merged component styles (breaking change) ([#533](https://github.com/tokenami/tokenami/pull/533))

**breaking change** — spread `css()` onto the element, e.g. `<div {...css(styles)} />`. replace the `cn` and `sx` helpers with `const [className, style] = button(props)` or `button({ size }, props)` for variants. apply both values after spreading props. upgrade `@tokenami/css` and rebuild your stylesheet with the matching CLI or Vite plugin.

**Migrating with AI**

> Migrate this project to the latest Tokenami API. Read the [updated README](https://github.com/tokenami/tokenami/blob/main/README.md) first. Replace `style={css(...)}` with `{...css(...)}` on native elements. Update `css.compose()` consumers to use the returned `[className, style]` tuple, passing props directly to the composed function. Preserve existing styles, variants, overrides and class names. Keep `css()` for one-off styles and `css.compose()` for reusable components. Regenerate the stylesheet, run typechecks and tests, and verify that the UI remains visually unchanged.

---

#### 💥 Breaking Change

- Redesign css() and css.compose() for utility classes and merged component styles (breaking change) [#533](https://github.com/tokenami/tokenami/pull/533) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- Avoid duplicate inline custom variables in css.compose() [#538](https://github.com/tokenami/tokenami/pull/538) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- Redesign the docs homepage and update interactive CSS examples [#537](https://github.com/tokenami/tokenami/pull/537) ([@jjenzz](https://github.com/jjenzz))
- Prevent inconsistent text sizing on iOS in the docs [#536](https://github.com/tokenami/tokenami/pull/536) ([@jjenzz](https://github.com/jjenzz))
- Correct the Preact logo tooltip on the homepage [#535](https://github.com/tokenami/tokenami/pull/535) ([@jjenzz](https://github.com/jjenzz))
- Unify homepage code typography [#534](https://github.com/tokenami/tokenami/pull/534) ([@jjenzz](https://github.com/jjenzz))
- Use css.compose for docs components and refine the hero [#532](https://github.com/tokenami/tokenami/pull/532) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.103 (Tue Dec 15 2026)

### Release Notes

#### Share CSS runtime settings and invalidate cached styles when app config changes ([#530](https://github.com/tokenami/tokenami/pull/530))

all `createCss` instances in the same runtime now share `aliases`. the last alias map you pass replaces the previous one. if you use separate maps, combine them in your app’s `tokenami.config` and call `createCss` with that config after your design system initialises.

---

#### 🏠 Housekeeping

- Pin the Playwright test job to Ubuntu 24.04 [#531](https://github.com/tokenami/tokenami/pull/531) ([@jjenzz](https://github.com/jjenzz))

#### 🏎 Performance

- Share CSS runtime settings and invalidate cached styles when app config changes [#530](https://github.com/tokenami/tokenami/pull/530) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- Add a Next.js docs site with interactive Tokenami examples [#529](https://github.com/tokenami/tokenami/pull/529) ([@jjenzz](https://github.com/jjenzz))
- Clarify component styling workflow and update Next.js examples [#528](https://github.com/tokenami/tokenami/pull/528) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.102 (Sun Sep 06 2026)

### Release Notes

#### Add `strict` config to disable arbitrary values ([#521](https://github.com/tokenami/tokenami/pull/521))

Arbitrary _values_ are now authored as normal CSS property values. The old `var(---, ...)` wrapper is no longer part of the public authoring path.

By default, Tokenami remains permissive for inline CSS literals. Projects that want stricter design-system guardrails can opt into strict mode:

```ts
export default createConfig({
  strict: true,
  // ...
});
```

With `strict: true`, properties configured in `tokenami.config` must use configured theme tokens, grid values, or CSS globals. Unconfigured properties continue to accept native CSS values.

---

#### 🚀 Enhancement

- Add `strict` config to disable arbitrary values [#521](https://github.com/tokenami/tokenami/pull/521) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- Fix theme tokens resolving element-level custom properties [#525](https://github.com/tokenami/tokenami/pull/525) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- Add Storylite deployment build script [#527](https://github.com/tokenami/tokenami/pull/527) ([@jjenzz](https://github.com/jjenzz))
- add link to nextjs example preview [#522](https://github.com/tokenami/tokenami/pull/522) ([@jjenzz](https://github.com/jjenzz))

#### 🏎 Performance

- Improve CSS runtime and composition performance [#526](https://github.com/tokenami/tokenami/pull/526) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.101 (Mon Jun 22 2026)

#### 🐛 Bug Fix

- fix vite hmr when `tokenami.config` changes [#519](https://github.com/tokenami/tokenami/pull/519) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- add selector specificity link from why tokenami section [#518](https://github.com/tokenami/tokenami/pull/518) ([@jjenzz](https://github.com/jjenzz))
- docs tweaks [#517](https://github.com/tokenami/tokenami/pull/517) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.100 (Sun Jun 21 2026)

#### 🚀 Enhancement

- reduce arbitrary selector specificity [#516](https://github.com/tokenami/tokenami/pull/516) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- add vite css config to readme [#515](https://github.com/tokenami/tokenami/pull/515) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.99 (Sat Jun 20 2026)

#### 🏎 Performance

- small css utility performance improvements [#514](https://github.com/tokenami/tokenami/pull/514) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.98 (Fri Jun 19 2026)

#### 🐛 Bug Fix

- fix vite layer ordering (cascade) [#512](https://github.com/tokenami/tokenami/pull/512) ([@jjenzz](https://github.com/jjenzz))
- fix inherit overrides in compose blocks [#511](https://github.com/tokenami/tokenami/pull/511) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.97 (Sat Jun 13 2026)

#### 🚀 Enhancement

- flag invalid token references in config [#508](https://github.com/tokenami/tokenami/pull/508) ([@jjenzz](https://github.com/jjenzz))
- add default responsive selectors to config stubs [#503](https://github.com/tokenami/tokenami/pull/503) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix config reloading in plugin [#509](https://github.com/tokenami/tokenami/pull/509) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- reduce unnecessary action builds [#507](https://github.com/tokenami/tokenami/pull/507) ([@jjenzz](https://github.com/jjenzz))
- limit release Discord workflow permissions [#506](https://github.com/tokenami/tokenami/pull/506) ([@jjenzz](https://github.com/jjenzz))
- address moderate dependabot alerts [#505](https://github.com/tokenami/tokenami/pull/505) ([@jjenzz](https://github.com/jjenzz))
- fix high severity dependabot alerts [#501](https://github.com/tokenami/tokenami/pull/501) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- add grid value to theme property mapping example [#502](https://github.com/tokenami/tokenami/pull/502) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.96 (Thu Jun 11 2026)

#### 🚀 Enhancement

- add vite bundler support [#496](https://github.com/tokenami/tokenami/pull/496) ([@jjenzz](https://github.com/jjenzz))
- match config order for value completions [#499](https://github.com/tokenami/tokenami/pull/499) ([@jjenzz](https://github.com/jjenzz))
- remove acorn/acorn-walk deps [#497](https://github.com/tokenami/tokenami/pull/497) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- remove undefined grid value from generated css [#498](https://github.com/tokenami/tokenami/pull/498) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- split cli dep out of `tokenami` pkg so it can be optional [#494](https://github.com/tokenami/tokenami/pull/494) ([@jjenzz](https://github.com/jjenzz))
- fix percy base builds from main [#495](https://github.com/tokenami/tokenami/pull/495) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.95 (Tue Jun 02 2026)

#### 🐛 Bug Fix

- fix `CSS.Properties` fallback completions for values [#491](https://github.com/tokenami/tokenami/pull/491) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- update "why tokenami" section in readme [#493](https://github.com/tokenami/tokenami/pull/493) ([@jjenzz](https://github.com/jjenzz))
- update initial example in readme to use compose [#492](https://github.com/tokenami/tokenami/pull/492) ([@jjenzz](https://github.com/jjenzz))
- updates readme to emphasise how specificity works with tokenami selectors [#490](https://github.com/tokenami/tokenami/pull/490) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.94 (Tue May 26 2026)

#### 🏎 Performance

- improve intellisense perf w/o requiring suggest tuning in settings.json [#489](https://github.com/tokenami/tokenami/pull/489) ([@jjenzz](https://github.com/jjenzz))
- flatten types to improve IDE performance [#481](https://github.com/tokenami/tokenami/pull/481) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- move canary release to release.yaml [#488](https://github.com/tokenami/tokenami/pull/488) ([@jjenzz](https://github.com/jjenzz))
- ensure cjs module interop for ts plugin [#484](https://github.com/tokenami/tokenami/pull/484) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.93 (Mon Dec 15 2025)

#### 🐛 Bug Fix

- fix empty selector error [#477](https://github.com/tokenami/tokenami/pull/477) ([@jjenzz](https://github.com/jjenzz))
- fix compose cache when passed variants as css override [#476](https://github.com/tokenami/tokenami/pull/476) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- upgrade to node version 22 [#480](https://github.com/tokenami/tokenami/pull/480) ([@jjenzz](https://github.com/jjenzz))
- upgrade auto release tool [#479](https://github.com/tokenami/tokenami/pull/479) ([@jjenzz](https://github.com/jjenzz))
- upgrade pnpm [#478](https://github.com/tokenami/tokenami/pull/478) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.92 (Fri Nov 07 2025)

#### 🐛 Bug Fix

- add reset for grid calc toggles [#473](https://github.com/tokenami/tokenami/pull/473) ([@jjenzz](https://github.com/jjenzz))
- fix `::-webkit-scrollbar` revert-layer behaviour [#472](https://github.com/tokenami/tokenami/pull/472) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- add audio player and improve homescreen for nextjs example [#474](https://github.com/tokenami/tokenami/pull/474) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.91 (Sun Oct 26 2025)

#### 🚀 Enhancement

- support comma separated selector strings in selector configs [#469](https://github.com/tokenami/tokenami/pull/469) ([@jjenzz](https://github.com/jjenzz))
- clean up redundant selectors in generated sheet (reduced nextjs example sheet size by ~8%) [#467](https://github.com/tokenami/tokenami/pull/467) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix overeager removal of parent pseudo-classes in #467 [#470](https://github.com/tokenami/tokenami/pull/470) ([@jjenzz](https://github.com/jjenzz))
- prevent compose block ast parsing errors from killing tokenami process [#468](https://github.com/tokenami/tokenami/pull/468) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- improve focus styles in nextjs example project [#471](https://github.com/tokenami/tokenami/pull/471) ([@jjenzz](https://github.com/jjenzz))
- improve legibility of sheet logic [#465](https://github.com/tokenami/tokenami/pull/465) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- add intro section to readme [#466](https://github.com/tokenami/tokenami/pull/466) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.90 (Mon Oct 06 2025)

#### 🚀 Enhancement

- add custom property support to pseudo elements [#464](https://github.com/tokenami/tokenami/pull/464) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- upgrade browserslist dependency [#463](https://github.com/tokenami/tokenami/pull/463) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.89 (Fri Oct 03 2025)

#### 🐛 Bug Fix

- fix autocompletions for overrides [#460](https://github.com/tokenami/tokenami/pull/460) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- general docs improvements [#462](https://github.com/tokenami/tokenami/pull/462) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.88 (Tue Sep 30 2025)

#### 🚀 Enhancement

- [ds] remove large unnecessary const strings from dts file [#457](https://github.com/tokenami/tokenami/pull/457) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- avoid relying on lightningcss to isolate unchainable selectors [#459](https://github.com/tokenami/tokenami/pull/459) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- fix percy shots in Safari and Firefox [#458](https://github.com/tokenami/tokenami/pull/458) ([@jjenzz](https://github.com/jjenzz))
- move remix example to test package with percy visual regression tests [#456](https://github.com/tokenami/tokenami/pull/456) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.87 (Sat Sep 27 2025)

### Release Notes

#### improve ts intellisense performance for properties ([#448](https://github.com/tokenami/tokenami/pull/448))

If you are using a VS Code-based editor, add these two settings to your `.vscode/settings.json` for further improvements:

```json
{
  "editor.suggest.filterGraceful": false,
  "editor.suggest.matchOnWordStartOnly": true,
}
```

---

#### 🚀 Enhancement

- automatically add colon after quoted completions [#451](https://github.com/tokenami/tokenami/pull/451) ([@jjenzz](https://github.com/jjenzz))
- add custom root selector support [#452](https://github.com/tokenami/tokenami/pull/452) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- reset toggles for descendant elements to fix prose styling [#453](https://github.com/tokenami/tokenami/pull/453) ([@jjenzz](https://github.com/jjenzz))

#### 🏎 Performance

- improve ts intellisense performance for properties [#448](https://github.com/tokenami/tokenami/pull/448) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.86 (Sun Apr 27 2025)

#### 🚀 Enhancement

- reduce duplication in stylesheet for unchainable pseudo-selectors [#445](https://github.com/tokenami/tokenami/pull/445) ([@jjenzz](https://github.com/jjenzz))
- allow vendor prefixed properties in alias config [#446](https://github.com/tokenami/tokenami/pull/446) ([@jjenzz](https://github.com/jjenzz))
- expose a `TokenValue` utility type for getting union of CSS vars from theme keys [#443](https://github.com/tokenami/tokenami/pull/443) ([@jjenzz](https://github.com/jjenzz))
- [ds] add grid mappings to `--gradient-[from|to|via]-stop` custom properties [#441](https://github.com/tokenami/tokenami/pull/441) ([@jjenzz](https://github.com/jjenzz))
- allow `grid` mappings for custom properties [#439](https://github.com/tokenami/tokenami/pull/439) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- add nextjs example project dev script [#444](https://github.com/tokenami/tokenami/pull/444) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- add playlist tracks to spotify-like nextjs app demo [#447](https://github.com/tokenami/tokenami/pull/447) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.85 (Sat Mar 29 2025)

#### 🐛 Bug Fix

- bypass compose cache when there are different overrides [#435](https://github.com/tokenami/tokenami/pull/435) ([@jjenzz](https://github.com/jjenzz))
- allow minus numbers as values in compose blocks [#434](https://github.com/tokenami/tokenami/pull/434) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- beginnings of a spotify-style example app with nextjs [#436](https://github.com/tokenami/tokenami/pull/436) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.84 (Fri Mar 28 2025)

#### 🐛 Bug Fix

- fix descendant selectors [#433](https://github.com/tokenami/tokenami/pull/433) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.83 (Fri Mar 28 2025)

#### 🐛 Bug Fix

- fix ts plugin details for theme values [#432](https://github.com/tokenami/tokenami/pull/432) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.82 (Fri Mar 28 2025)

#### 🐛 Bug Fix

- remove symbol keys to fix RSC support [#431](https://github.com/tokenami/tokenami/pull/431) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- update monorepo dependencies [#429](https://github.com/tokenami/tokenami/pull/429) ([@jjenzz](https://github.com/jjenzz))
- remove redundant CI declarations [#428](https://github.com/tokenami/tokenami/pull/428) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- update ci command to run sequentially regardless of errors [#430](https://github.com/tokenami/tokenami/pull/430) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.81 (Fri Mar 21 2025)

### Release Notes

#### remove responsive variants api ([#427](https://github.com/tokenami/tokenami/pull/427))

the `responsiveVariants` api in `css.compose` has been removed to reduce the size and runtime overhead of the `css` utility. please update to use `variants` instead. while cumbersome, you can implement `responsiveVariants` manually (see [ticket](https://github.com/tokenami/tokenami/issues/419)).

---

#### 💥 Breaking Change

- remove responsive variants api [#427](https://github.com/tokenami/tokenami/pull/427) ([@jjenzz](https://github.com/jjenzz))

#### 🚀 Enhancement

- improve intellisense details in zed [#425](https://github.com/tokenami/tokenami/pull/425) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix missing default css export [#424](https://github.com/tokenami/tokenami/pull/424) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- docs improvements and supports section updates [#426](https://github.com/tokenami/tokenami/pull/426) ([@jjenzz](https://github.com/jjenzz))
- add dx images to readme [#421](https://github.com/tokenami/tokenami/pull/421) ([@jjenzz](https://github.com/jjenzz))
- reorganise documentation [#420](https://github.com/tokenami/tokenami/pull/420) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.80 (Sat Mar 15 2025)

#### 🐛 Bug Fix

- fix missing base selectors [#418](https://github.com/tokenami/tokenami/pull/418) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.79 (Sat Mar 15 2025)

#### 🚀 Enhancement

- remove redundant rules in stylesheet for `::selection` selectors [#416](https://github.com/tokenami/tokenami/pull/416) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix arbitrary selector suggestions [#417](https://github.com/tokenami/tokenami/pull/417) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.78 (Sat Mar 15 2025)

### Release Notes

#### move compose styles to stylesheet and generate class names ([#391](https://github.com/tokenami/tokenami/pull/391))

styles in compose blocks are now extracted into your stylesheet for reuse, reducing redundancy in HTML by replacing repetitive component styles with a class name. as a result, the `css.compose` return type has been updated:

```tsx
const Button = ({ size = 'small', ...props }) => {
  const [cn, css] = button({ size });
  return <button {...props} className={cn(props.className)} style={css(props.style)} />;
};

const button = css.compose({
  '--color': 'var(--color_white)',

  variants: {
    size: {
      small: { '--padding': 2 },
      large: { '--padding': 3 },
    },
  },
});
```

#### remove `tokenami.ev.ci.d.ts` requirement in favour of running `tokenami check` during CI ([#413](https://github.com/tokenami/tokenami/pull/413))

if your project is set up for continuous integration, remove the `.tokenami/tokenami.env.ci.d.ts` and `tsconfig.ci.json` files, and add `tokenami check` to your typechecking step to validate tokenami properties instead. 

```sh
tokenami check && tsc --noEmit
```

---

#### 💥 Breaking Change

- move compose styles to stylesheet and generate class names [#391](https://github.com/tokenami/tokenami/pull/391) ([@jjenzz](https://github.com/jjenzz))
- remove `tokenami.ev.ci.d.ts` requirement in favour of running `tokenami check` during CI [#413](https://github.com/tokenami/tokenami/pull/413) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix ast parsing for compose blocks [#410](https://github.com/tokenami/tokenami/pull/410) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- fix discord notification json error [#408](https://github.com/tokenami/tokenami/pull/408) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- update docs for custom properties [#409](https://github.com/tokenami/tokenami/pull/409) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.77 (Sun Feb 09 2025)

### Release Notes

#### move ts-plugin and dev package into new `tokenami` package ([#400](https://github.com/tokenami/tokenami/pull/400))

the `@tokenami/dev` and `@tokenami/ts-plugin` packages have been deprecated and merged into a new `tokenami` package. please install `tokenami` instead and update your `tsconfig.json` plugin name to "tokenami".

---

#### 💥 Breaking Change

- move ts-plugin and dev package into new `tokenami` package [#400](https://github.com/tokenami/tokenami/pull/400) ([@jjenzz](https://github.com/jjenzz))
- fix canary builds [#405](https://github.com/tokenami/tokenami/pull/405) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- publish canary releases to npm registry [#407](https://github.com/tokenami/tokenami/pull/407) ([@jjenzz](https://github.com/jjenzz))
- update labels to represent changes in changelog [#406](https://github.com/tokenami/tokenami/pull/406) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.76 (Fri Feb 07 2025)

### Release Notes

#### [dev] remove redundant `createConfig` export ([#401](https://github.com/tokenami/tokenami/pull/401))

older versions of tokenami  (<= 0.0.7) depended on a `createConfig` export from `@tokenami/dev`. if you're upgrading from any of those versions, you'll need to import from `@tokenami/css` instead, as documented in more recent versions of the readme.

---

#### 💥 Breaking Change

- [dev] remove redundant `createConfig` export [#401](https://github.com/tokenami/tokenami/pull/401) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- fix canary builds [#405](https://github.com/tokenami/tokenami/pull/405) ([@jjenzz](https://github.com/jjenzz))
- use pr code for canary builds [#404](https://github.com/tokenami/tokenami/pull/404) ([@jjenzz](https://github.com/jjenzz))
- update discord release workflow to use github api for manual release notifications [#403](https://github.com/tokenami/tokenami/pull/403) ([@jjenzz](https://github.com/jjenzz))
- add workflow inputs for manual discord releases [#402](https://github.com/tokenami/tokenami/pull/402) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.75 (Tue Dec 10 2024)

### Release Notes

#### [ds] replace alpha tokens with number type ([#396](https://github.com/tokenami/tokenami/pull/396))

the `--opacity` property now only accepts number values so you aren't restricted to alpha token steps. if you were using the alpha tokens, update them with number values between `0` and `1`.

#### [ds] add `color-space` property for configuring `srgb`, `oklch`, or `oklab` ([#394](https://github.com/tokenami/tokenami/pull/394))

the `--gradient_hd-to-[t|r|b|l|tr|tl|br|bl]` tokens have been removed from the official design system in favour of setting the `--color-space` custom property on a root element.

---

#### 💥 Breaking Change

- [ds] replace alpha tokens with number type [#396](https://github.com/tokenami/tokenami/pull/396) ([@jjenzz](https://github.com/jjenzz))
- [ds] add `color-space` property for configuring `srgb`, `oklch`, or `oklab` [#394](https://github.com/tokenami/tokenami/pull/394) ([@jjenzz](https://github.com/jjenzz))

#### 🚀 Enhancement

- [ds] add `mix-{}-color` and `mix-{}-percent` properties for color opacity, tint, and shade [#395](https://github.com/tokenami/tokenami/pull/395) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- [ds] fix `webkit-search-decoration` pseudo-element selector [#397](https://github.com/tokenami/tokenami/pull/397) ([@pawelblaszczyk5](https://github.com/pawelblaszczyk5))

#### 🏠 Housekeeping

- allow forked prs to run approved canary builds [#398](https://github.com/tokenami/tokenami/pull/398) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 2

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))
- Paweł Błaszczyk ([@pawelblaszczyk5](https://github.com/pawelblaszczyk5))

---

# v0.0.74 (Fri Nov 29 2024)

### Release Notes

#### add support for experimental CSS properties ([#389](https://github.com/tokenami/tokenami/pull/389))

please move any custom properties defined in your `properties` config to the more explicit `customProperties` object in your theme.

---

#### 💥 Breaking Change

- add support for experimental CSS properties [#389](https://github.com/tokenami/tokenami/pull/389) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix escaping override in consumer codebases [#390](https://github.com/tokenami/tokenami/pull/390) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.73 (Fri Nov 15 2024)

### Release Notes

#### improve `tokenami.config` type safety ([#383](https://github.com/tokenami/tokenami/pull/383))

any root tokens declared alongside `modes` in your theme object need to be moved inside a `root` object:

```diff
export default createConfig({
  theme: {
    modes: {
      color: {
        'slate-100': '#f1f5f9',
        'slate-700': '#334155',
        'sky-500': '#0ea5e9',
      },
    },
+   root: {
      radii: {
        rounded: '10px',
        circle: '9999px',
        none: 'none',
      },
+   }
  },
});
```

---

#### 💥 Breaking Change

- improve `tokenami.config` type safety [#383](https://github.com/tokenami/tokenami/pull/383) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix ast parser error when compose blocks are commented out [#382](https://github.com/tokenami/tokenami/pull/382) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.72 (Sat Nov 09 2024)

#### 🐛 Bug Fix

- apply resets to universal selector [#381](https://github.com/tokenami/tokenami/pull/381) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.71 (Sat Nov 09 2024)

#### 🐛 Bug Fix

- use .js imports in generated env file to support nodenext envs [#379](https://github.com/tokenami/tokenami/pull/379) ([@jjenzz](https://github.com/jjenzz))
- fix arbitrary selectors for descendant elements [#378](https://github.com/tokenami/tokenami/pull/378) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.70 (Sun Oct 20 2024)

#### 🚀 Enhancement

- match theme order for intellisense tokens [#373](https://github.com/tokenami/tokenami/pull/373) ([@jjenzz](https://github.com/jjenzz))
- import `TokenamiProperties` in env file only when used [#372](https://github.com/tokenami/tokenami/pull/372) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- prevent duplicate arbitrary selector styles when including third-party stylesheet [#374](https://github.com/tokenami/tokenami/pull/374) ([@jjenzz](https://github.com/jjenzz))
- fix arbitrary attribute selectors [#371](https://github.com/tokenami/tokenami/pull/371) ([@jjenzz](https://github.com/jjenzz))
- fix negative grid calcs [#370](https://github.com/tokenami/tokenami/pull/370) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- remove redundant custom property [#369](https://github.com/tokenami/tokenami/pull/369) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.69 (Fri Oct 18 2024)

#### 🚀 Enhancement

- [ds] add high definition gradients with oklch [#363](https://github.com/tokenami/tokenami/pull/363) ([@jjenzz](https://github.com/jjenzz))
- [ds] use srgb colour hint for linear gradients [#362](https://github.com/tokenami/tokenami/pull/362) ([@jjenzz](https://github.com/jjenzz))
- [ds] use lightningcss for P3 fallbacks [#361](https://github.com/tokenami/tokenami/pull/361) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- [ds] fix missing clamp types [#364](https://github.com/tokenami/tokenami/pull/364) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.68 (Sun Oct 13 2024)

#### 🐛 Bug Fix

- fix autogenerated `TokenamiProperties` type in `tokenami.env.d.ts` [#359](https://github.com/tokenami/tokenami/pull/359) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.67 (Sun Oct 13 2024)

### Release Notes

#### [ds] limit fluid font sizes to theme tokens ([#354](https://github.com/tokenami/tokenami/pull/354))

If you're using the `--fluid-text-size_*` tokens and related custom properties, the properties accept theme tokens only now. to support this change, the fluid breakpoint tokens have all been renamed with a `-clamp` suffix.

```diff
css({
-  '--font-size': 'var(--fluid-text-size_min-max)',
-  '--fluid-text-size-min': 0.75,
-  '--fluid-text-size-max': 1.125,
+  '--font-size': 'var(--fluid-text-size-clamp_min-max)',
+  '--fluid-text-size-min': 'var(--fluid-text-size_xs)',
+  '--fluid-text-size-max': 'var(--fluid-text-size_lg)',
});
```

---

#### 💥 Breaking Change

- [ds] limit fluid font sizes to theme tokens [#354](https://github.com/tokenami/tokenami/pull/354) ([@jjenzz](https://github.com/jjenzz))

#### 🚀 Enhancement

- add radix p3 colours to design system [#357](https://github.com/tokenami/tokenami/pull/357) ([@jjenzz](https://github.com/jjenzz))
- add nested theme selector support [#356](https://github.com/tokenami/tokenami/pull/356) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.66 (Fri Sep 13 2024)

#### 🚀 Enhancement

- make `css` utility behave more like `tailwind-merge` [#350](https://github.com/tokenami/tokenami/pull/350) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- [ds] add logical aliases for `border-{color|width|style}` [#351](https://github.com/tokenami/tokenami/pull/351) ([@jjenzz](https://github.com/jjenzz))
- make ts plugin error for invalid special chars [#349](https://github.com/tokenami/tokenami/pull/349) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- css util updates [#352](https://github.com/tokenami/tokenami/pull/352) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- remove stackblitz from readme [#347](https://github.com/tokenami/tokenami/pull/347) ([@jjenzz](https://github.com/jjenzz))
- add instructions for vscode intellisense settings [#346](https://github.com/tokenami/tokenami/pull/346) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.65 (Sat Sep 07 2024)

#### 🚀 Enhancement

- prevent esm warning in node 22 projects [#345](https://github.com/tokenami/tokenami/pull/345) ([@jjenzz](https://github.com/jjenzz))
- remove unused layers from minified stylesheet [#344](https://github.com/tokenami/tokenami/pull/344) ([@jjenzz](https://github.com/jjenzz))
- [ts-plugin] match detail panel swatch in intellisense for alpha colours [#342](https://github.com/tokenami/tokenami/pull/342) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- fix shorthand overrides for logical properties [#343](https://github.com/tokenami/tokenami/pull/343) ([@jjenzz](https://github.com/jjenzz))
- [ds] fix `border-*` mappings, overrides, and global reset rule [#341](https://github.com/tokenami/tokenami/pull/341) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.64 (Fri Aug 30 2024)

### Release Notes

#### keep radix naming convention for alpha colours ([#338](https://github.com/tokenami/tokenami/pull/338))

if you're using any alpha colours from the new tokenami design system, rename them from `var(--color_{name}{n}a)` to `var(--color_{name}A{n})`.

---

#### 💥 Breaking Change

- keep radix naming convention for alpha colours [#338](https://github.com/tokenami/tokenami/pull/338) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.63 (Fri Aug 30 2024)

#### 🚀 Enhancement

- add light/dark bg color to translucent swatches in intellisense detail [#337](https://github.com/tokenami/tokenami/pull/337) ([@jjenzz](https://github.com/jjenzz))
- make CSS vars inherited by default when equivalent CSS property is inheritable [#335](https://github.com/tokenami/tokenami/pull/335) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- prevent colour swatches in intellisense for number strings (e.g. font-weights) [#336](https://github.com/tokenami/tokenami/pull/336) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.62 (Thu Aug 29 2024)

### Release Notes

#### add official tokenami design system package (`@tokenami/ds`) ([#331](https://github.com/tokenami/tokenami/pull/331))

Tokenami now has a prebuilt design system/theme to help you get up and running quickly 🎉  it features:

- Global reset based on [Preflight from Tailwind](https://unpkg.com/tailwindcss@3.4.4/src/css/preflight.css)
- [Radix UI colours](https://www.radix-ui.com/colors/docs/palette-composition/scales) enabling dark mode by default
- [Fluid spacing and font sizes](https://utopia.fyi/) for responsive design
- Right-to-left support out of the box (`padding-left` becomes `padding-inline-start` etc.)
- Custom aliases for common properties, such as `--p` for `padding` and `--px` for `padding-left` and `padding-right`

Follow the [migration guide](https://github.com/tokenami/tokenami/pull/331) in the PR description to resolve breaking changes in your project.

---

#### 💥 Breaking Change

- add official tokenami design system package (`@tokenami/ds`) [#331](https://github.com/tokenami/tokenami/pull/331) ([@jjenzz](https://github.com/jjenzz))

#### 🚀 Enhancement

- add grid toggle to stylesheet to preserve number property values [#330](https://github.com/tokenami/tokenami/pull/330) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- add `publishConfig` to public packages [#334](https://github.com/tokenami/tokenami/pull/334) ([@jjenzz](https://github.com/jjenzz))
- fix ds package version [#333](https://github.com/tokenami/tokenami/pull/333) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.61 (Sun Aug 18 2024)

#### 🚀 Enhancement

- add support for mixed custom properties and hardcoded values in theme modes [#327](https://github.com/tokenami/tokenami/pull/327) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.60 (Sun Aug 18 2024)

### Release Notes

#### improve ts plugin performance with trie search ([#326](https://github.com/tokenami/tokenami/pull/326))

intellisense behaviour has changed significantly which may seem a little jarring at first. results are chunked so they will update with more specific matches when you type an underscore, similar to typing colon in tailwind. this was necessary to improve intellisense performance for projects with larger themes. 

if you select a result suffixed with underscore, press `CTRL+SPACE` to reopen intellisense with matches at that position.

https://github.com/user-attachments/assets/9c64f791-8480-4a22-9b26-4979851682aa

---

#### 🚀 Enhancement

- improve ts plugin performance with trie search [#326](https://github.com/tokenami/tokenami/pull/326) ([@jjenzz](https://github.com/jjenzz))
- allow partial theme in modes [#325](https://github.com/tokenami/tokenami/pull/325) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- selector support for all custom properties in theme values [#324](https://github.com/tokenami/tokenami/pull/324) ([@jjenzz](https://github.com/jjenzz))
- add global layer [#323](https://github.com/tokenami/tokenami/pull/323) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.59 (Sun Jul 07 2024)

#### 🚀 Enhancement

- add ts plugin colour swatches for custom colour theme keys [#321](https://github.com/tokenami/tokenami/pull/321) ([@jjenzz](https://github.com/jjenzz))
- replace css vars in colors with fallbacks for ts plugin swatches [#320](https://github.com/tokenami/tokenami/pull/320) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- shorter demo video [#316](https://github.com/tokenami/tokenami/pull/316) ([@jjenzz](https://github.com/jjenzz))
- comprehensive demo vid [#314](https://github.com/tokenami/tokenami/pull/314) ([@jjenzz](https://github.com/jjenzz))
- add double-dash specificity info [#313](https://github.com/tokenami/tokenami/pull/313) ([@jjenzz](https://github.com/jjenzz))
- improve why double-dash [#312](https://github.com/tokenami/tokenami/pull/312) ([@jjenzz](https://github.com/jjenzz))
- why double-dash section [#311](https://github.com/tokenami/tokenami/pull/311) ([@jjenzz](https://github.com/jjenzz))
- fully typed and static clarity [#310](https://github.com/tokenami/tokenami/pull/310) ([@jjenzz](https://github.com/jjenzz))
- move why section [#308](https://github.com/tokenami/tokenami/pull/308) ([@jjenzz](https://github.com/jjenzz))
- add stackblitz demo to readme [#307](https://github.com/tokenami/tokenami/pull/307) ([@jjenzz](https://github.com/jjenzz))
- fix readme heading [#306](https://github.com/tokenami/tokenami/pull/306) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.58 (Sun Jun 30 2024)

### Release Notes

#### add selector support to custom properties ([#305](https://github.com/tokenami/tokenami/pull/305))

please remove the triple-dash prefix for any custom properties you have defined in the `properties` object of your `tokenami.config` and update usage with a double-dash prefix. custom properties now behave like regular properties to enable selector support.

---

#### 💥 Breaking Change

- add selector support to custom properties [#305](https://github.com/tokenami/tokenami/pull/305) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- recursively generate theme in stylesheet [#304](https://github.com/tokenami/tokenami/pull/304) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.57 (Sat Jun 15 2024)

### Release Notes

#### revert breaking change to known properties config shape ([#302](https://github.com/tokenami/tokenami/pull/302))

this reverts the breaking change in [v0.0.54](https://github.com/tokenami/tokenami/releases/tag/v0.0.54), so it can be ignored. sorry for the messing around today. hoping i've switched this back quickly enough before it impacted anyone 🙈

---

#### 🐛 Bug Fix

- revert breaking change to known properties config shape [#302](https://github.com/tokenami/tokenami/pull/302) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.56 (Fri Jun 14 2024)

#### 🚀 Enhancement

- inherit custom property values [#300](https://github.com/tokenami/tokenami/pull/300) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.55 (Fri Jun 14 2024)

#### 🐛 Bug Fix

- downgrade lightningcss to fix style generation [#299](https://github.com/tokenami/tokenami/pull/299) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.54 (Fri Jun 14 2024)

### Release Notes

#### allow typed custom properties ([#297](https://github.com/tokenami/tokenami/pull/297))

if you are configuring your own `properties` in your `tokenami.config`, please update each property with a double-dash prefix to avoid breaking changes.

---

#### 💥 Breaking Change

- allow typed custom properties [#297](https://github.com/tokenami/tokenami/pull/297) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- intellisense color previews for all color formats [#296](https://github.com/tokenami/tokenami/pull/296) ([@jjenzz](https://github.com/jjenzz))
- fix css package transitive dep [#292](https://github.com/tokenami/tokenami/pull/292) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- upgrade turbo [#295](https://github.com/tokenami/tokenami/pull/295) ([@jjenzz](https://github.com/jjenzz))
- remove redundant `removeSpecialCharEscaping` from ts-plugin [#288](https://github.com/tokenami/tokenami/pull/288) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- move typescript CI instructions to typescript section [#298](https://github.com/tokenami/tokenami/pull/298) ([@jjenzz](https://github.com/jjenzz))
- add vue support to readme [#290](https://github.com/tokenami/tokenami/pull/290) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.53 (Sat Jun 01 2024)

#### 🚀 Enhancement

- arbitrary selector support [#283](https://github.com/tokenami/tokenami/pull/283) ([@jjenzz](https://github.com/jjenzz))
- css package size and monorepo improvements [#285](https://github.com/tokenami/tokenami/pull/285) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- add missing `d.cts` type exports [#286](https://github.com/tokenami/tokenami/pull/286) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- improve dev mode orchestration/perf with turborepo [#287](https://github.com/tokenami/tokenami/pull/287) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.52 (Mon May 27 2024)

#### 🚀 Enhancement

- descendant selector support [#284](https://github.com/tokenami/tokenami/pull/284) ([@jjenzz](https://github.com/jjenzz))

#### 📝 Documentation

- add global styles to docs [#278](https://github.com/tokenami/tokenami/pull/278) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.51 (Sun May 26 2024)

#### 🚀 Enhancement

- global styles support in `tokenami.config` [#277](https://github.com/tokenami/tokenami/pull/277) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.50 (Sun May 26 2024)

#### 🚀 Enhancement

- prevent watch mode from exiting on config syntax errors [#275](https://github.com/tokenami/tokenami/pull/275) ([@jjenzz](https://github.com/jjenzz))
- support all browserslist config formats [#276](https://github.com/tokenami/tokenami/pull/276) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.49 (Sat May 25 2024)

#### 🐛 Bug Fix

- loosen `@tokenami/dev` peerDependencies [#274](https://github.com/tokenami/tokenami/pull/274) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.48 (Sat May 25 2024)

#### 🚀 Enhancement

- provide ts errors for invalid selectors with special chars [#273](https://github.com/tokenami/tokenami/pull/273) ([@jjenzz](https://github.com/jjenzz))

#### 🐛 Bug Fix

- include missing quotes in property insert text [#270](https://github.com/tokenami/tokenami/pull/270) ([@jjenzz](https://github.com/jjenzz))
- add support for multiple ampersands in selectors [#269](https://github.com/tokenami/tokenami/pull/269) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- insignificant repo tlc that was bugging me [#271](https://github.com/tokenami/tokenami/pull/271) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.47 (Fri May 17 2024)

#### 🐛 Bug Fix

- allow grid properties to also accept grid values from theme [#267](https://github.com/tokenami/tokenami/pull/267) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.46 (Fri May 10 2024)

#### 🐛 Bug Fix

- add exports to package.json for `@tokenami/config`, `@tokenami/css`, and `@tokenami/dev` [#265](https://github.com/tokenami/tokenami/pull/265) ([@jjenzz](https://github.com/jjenzz))

#### 🏠 Housekeeping

- add `size-limit` action [#264](https://github.com/tokenami/tokenami/pull/264) ([@jjenzz](https://github.com/jjenzz))
- add `size-limit` package [#263](https://github.com/tokenami/tokenami/pull/263) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))

---

# v0.0.45 (Mon Apr 22 2024)

#### 🚀 Enhancement

- replace changesets with auto [#261](https://github.com/tokenami/tokenami/pull/261) ([@jjenzz](https://github.com/jjenzz))

#### Authors: 1

- Jenna Smith ([@jjenzz](https://github.com/jjenzz))
