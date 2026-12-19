import { expect, test } from '@playwright/test';
import percySnapshot from '@percy/playwright';

test.describe('Tokenami Visual Regression Tests', () => {
  test('default', async ({ page }) => {
    await page.goto('/');
    await percySnapshot(page, 'default', {
      widths: [1920, 375],
    });
  });

  test('design system button preserves the caller’s border colour override', async ({ page }) => {
    await page.goto('/');
    const button = page.getByTestId('border-button');
    await expect(button).toHaveCSS('border-bottom-style', 'solid');
    await expect(button).toHaveCSS('border-bottom-width', '1px');
    await expect(button).toHaveCSS('border-bottom-color', 'rgb(255, 0, 0)');
  });

  test('hover', async ({ page }) => {
    await page.goto('/');
    await page.addStyleTag({
      content: '* { transition: none !important; animation: none !important; }',
    });
    const button = page.getByTestId('hover-button');
    const before = await button.evaluate((el) => getComputedStyle(el).backgroundColor);
    await button.hover();
    await expect(button).not.toHaveCSS('background-color', before);
    // The later zero border overrides border-block-end. WebKit previously
    // restored a 3px currentColor border when the missing longhand rolled back.
    await expect(button).toHaveCSS('border-bottom-width', '0px');
    // Percy renders a new document without the local browser's pointer.
    const colors = await button.evaluate((el) => {
      const { color, backgroundColor } = getComputedStyle(el);
      return `color: ${color}; background-color: ${backgroundColor};`;
    });
    await percySnapshot(page, 'hover', {
      percyCSS: `[data-testid="hover-button"] { ${colors} }`,
      widths: [1920, 375],
      scope: '[data-testid="hover-button"]',
    });
  });

  test('selection', async ({ page }) => {
    await page.goto('/?percy-select=1');
    await percySnapshot(page, 'selection', {
      widths: [1920, 375],
      scope: '[data-testid="selection"]',
      enableJavaScript: true,
    });
  });
});

test('component and utility inherit read the same variable on hover', async ({ page }) => {
  await page.goto('/?cascade');
  const child = page.getByTestId('inherit');
  await expect(child).toHaveCSS('height', '10px');
  await child.hover();
  await expect(page.getByTestId('parent')).toHaveCSS('height', '20px');
  await expect(page.getByTestId('native-inherit')).toHaveCSS('height', '20px');
  await expect(child).toHaveCSS('height', '10px');
  await expect(page.getByTestId('utility-inherit')).toHaveCSS('height', '10px');
  await expect(page.getByTestId('reset')).toHaveCSS('padding-left', '0px');
  for (const name of ['logical', 'partial']) {
    await expect(page.getByTestId(name)).toHaveCSS('padding-top', '20px');
    await expect(page.getByTestId(name)).toHaveCSS('padding-bottom', '20px');
  }
});

test('responsive variables stay local and children inherit computed font sizes', async ({
  page,
}) => {
  await page.goto('/?cascade');
  for (const [width, size] of [
    [500, '10px'],
    [1000, '15px'],
  ] as const) {
    await page.setViewportSize({ width, height: 600 });
    await expect(page.getByTestId('own-size')).toHaveCSS('font-size', '14px', { timeout: 1000 });
    await expect(page.getByTestId('relative-size')).toHaveCSS('font-size', size);
    await expect(page.getByTestId('inherited-size')).toHaveCSS('font-size', size, {
      timeout: 1000,
    });
    await expect(page.getByTestId('component-size')).toHaveCSS('font-size', '15px');
  }
});

test('rolls back logical defaults in the same responsive condition', async ({ page }) => {
  await page.goto('/?cascade');
  const el = page.getByTestId('responsive-logical');
  await page.setViewportSize({ width: 1000, height: 800 });
  await expect(el).toHaveCSS('padding-left', '25px');
  await expect(el).toHaveCSS('padding-right', '15px');
  await page.setViewportSize({ width: 500, height: 800 });
  await expect(el).toHaveCSS('padding-left', '0px');
});

test('gradients resolve where their inputs change, including on an unstyled child', async ({
  page,
}) => {
  await page.goto('/?cascade');
  const target = page.getByTestId('nested-gradient');
  await expect(target).toHaveCSS('background-image', /linear-gradient.*255, 0, 0.*0, 0, 255/);
  await page
    .getByTestId('gradient-source')
    .evaluate((el) => el.style.setProperty('--gradient-from', 'lime'));
  await expect(target).toHaveCSS('background-image', /linear-gradient.*0, 255, 0.*0, 0, 255/);
});

test('pseudo-elements resolve gradients from their originating element', async ({ page }) => {
  await page.goto('/');
  const image = await page
    .getByTestId('gradient')
    .evaluate((el) => getComputedStyle(el, '::before').backgroundImage);
  expect(image).toMatch(/^linear-gradient\(/);
});

test('missing longhand variables fall back to the shorthand and still accept overrides', async ({
  page,
}) => {
  await page.goto('/?cascade');
  for (const id of ['initial-left', 'utility-initial', 'inherit-left']) {
    await expect(page.getByTestId(id)).toHaveCSS('padding-left', '20px');
  }
  await expect(page.getByTestId('override-left')).toHaveCSS('padding-left', '5px');
  await expect(page.getByTestId('override-all')).toHaveCSS('padding-left', '8px');
});

test('child paragraph styles stop at the blockquote’s direct children', async ({ page }) => {
  await page.goto('/');
  const quote = page.getByTestId('selection');
  const indigo = await quote.evaluate((el) => {
    const probe = document.createElement('span');
    probe.style.backgroundColor = 'var(--color_indigo5)';
    el.append(probe);
    const color = getComputedStyle(probe).backgroundColor;
    probe.remove();
    return color;
  });
  await expect(quote).toHaveCSS('background-color', indigo);
  await expect(quote).toHaveCSS('padding-left', '8px');
  await expect(quote).not.toHaveCSS('border-radius', '0px');

  // A styled wrapper used to reactivate inherited child selectors via [style] > p.
  await quote.evaluate((el) => {
    const wrapper = document.createElement('div');
    wrapper.style.margin = '0';
    el.replaceWith(wrapper);
    wrapper.append(el);
  });
  await expect(quote).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect(quote).toHaveCSS('padding-left', '0px');
  await expect(quote).toHaveCSS('border-radius', '0px');
});

test('utility-styled text inherits the root sans-serif font', async ({ page }) => {
  await page.goto('/');
  const family = await page.locator('html').evaluate((el) => getComputedStyle(el).fontFamily);
  expect(family).toContain('sans-serif');

  for (const text of [
    page.getByTestId('gradient'),
    page.getByText('Should inherit 20px padding'),
    page.getByText('Testing prose'),
    page.getByText('i should be red'),
    page.getByText('i should be amber'),
    page.getByText('should be 50% width'),
  ]) {
    await expect(text).toHaveCSS('font-family', family);
  }
});

test('mobile quote keeps its figure margins and padding on every side', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto('/');
  const quote = page.getByTestId('selection');
  const figure = page.locator('figure').filter({ has: quote });

  // WebKit used to drop three margins and both padding axes on this figure.
  for (const side of ['top', 'right', 'bottom', 'left']) {
    await expect(figure).toHaveCSS(`margin-${side}`, '40px');
    await expect(figure).toHaveCSS(`padding-${side}`, '32px');
  }
  // Check the space available for the quote independently of font metrics.
  await expect(quote).toHaveCSS('width', '231px');
});
