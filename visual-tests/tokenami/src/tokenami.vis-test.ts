import { expect, test } from '@playwright/test';
import percySnapshot from '@percy/playwright';

test.describe('Tokenami Visual Regression Tests', () => {
  test('default', async ({ page }) => {
    await page.goto('/');
    await percySnapshot(page, 'default', {
      widths: [1920, 375],
    });
  });

  test('hover', async ({ page }) => {
    await page.goto('/');
    await page.addStyleTag({
      content: '* { transition: none !important; animation: none !important; --hover:; }',
    });
    await percySnapshot(page, 'hover', {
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

test('native keywords follow parent state and logical resets preserve physical padding', async ({
  page,
}) => {
  await page.goto('/?cascade');
  const child = page.getByTestId('inherit');
  await expect(child).toHaveCSS('height', '10px');
  await child.hover();
  await expect(child).toHaveCSS('height', '20px');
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
