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
