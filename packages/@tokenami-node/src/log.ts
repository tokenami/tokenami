/* -------------------------------------------------------------------------------------------------
 * error
 * -----------------------------------------------------------------------------------------------*/

function error(str: string): never {
  const label = color(ANSI.bgRed, ' tokenami ');
  const message = color(ANSI.red, str);
  console.error(`${label} ${message}`);
  process.exit(1);
}

/* -------------------------------------------------------------------------------------------------
 * debug
 * -----------------------------------------------------------------------------------------------*/

function debug(str: string) {
  const label = color(ANSI.bgYellow, ' tokenami ');
  const message = color(ANSI.yellow, str);
  console.debug(`${label} ${message}`);
}

/* -------------------------------------------------------------------------------------------------
 * color
 * -----------------------------------------------------------------------------------------------*/

const ANSI = {
  red: '\x1b[31m',
  bgRed: '\x1b[41m',
  yellow: '\x1b[33m',
  bgYellow: '\x1b[43m',
  reset: '\x1b[0m',
};

function color(code: string, str: string) {
  return `${code}${str}${ANSI.reset}`;
}

/* ---------------------------------------------------------------------------------------------- */

export { error, debug };
