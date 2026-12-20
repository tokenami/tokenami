import { expect, it } from 'vitest';
import { ComposeMatcher } from './compose-matcher';

it('skips unrelated calls with the generated config until an alias is added', () => {
  const matcher = new ComposeMatcher(['css\\.compose']);
  expect(matcher.mayContainCall('css.compose({})')).toBe(true);
  expect(matcher.mayContainCall('styled({})')).toBe(false);

  const withAlias = new ComposeMatcher(['css\\.compose', 'styled']);
  expect(withAlias.mayContainCall('styled({})')).toBe(true);
});
