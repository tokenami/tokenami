import { css, type TokenamiProperties, type Variants } from '@tokenami/css';

css.compose({ '--landscape_co': 'red' });

function compose<T>(variants: { [K in keyof T]: { [V in keyof T[K]]: TokenamiProperties } }) {
  return css.compose({ variants });
}

const base = css.compose({ variants: {} });
const button = compose({ size: { sm: {} }, active: { true: {} }, count: { '1': {} } });
const selection: Variants<typeof button> = { size: 'sm', active: false, count: 1 };
button(selection, { className: 'button' });
css.compose({ includes: [base, button] });

// @ts-expect-error The wrapper must preserve the inferred size values.
button({ size: 'lg' });

// @ts-expect-error Explicit any still requires each variant style to be Tokenami properties.
css.compose<any>({ variants: { size: { sm: 5 } } });

type ButtonVariants = { size: { sm: {} } } | { tone: { red: {} } };
// @ts-expect-error Variants with no shared keys still require valid styles.
css.compose<ButtonVariants>({ variants: { size: { sm: 5 } } });
