import { expect, test, type Page } from '@playwright/test';
import { css } from '@tokenami/css';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

test.beforeEach(async ({ page }) => {
  await page.goto('/?cascade');
});

// Use the generated stylesheet and serialize the utility's encoded keys as CSS text.
async function render(page: Page, props: ReturnType<typeof css>, classes = 'card active') {
  const html = renderToStaticMarkup(
    createElement('div', { tabIndex: 0, ...props, className: classes + ' ' + props.className })
  );
  await page.locator('body').evaluate((body, html) => {
    body.insertAdjacentHTML('beforeend', html);
  }, html);
  return page.locator('body > .card').last();
}

test('composed arbitrary selectors take priority over named selectors', async ({
  page,
}) => {
  const card = css.compose({
    '--{&.card.active}_padding': '8px',
    '--{&.card}_padding': '2px',
    '--focus_padding': '6px',
  } as {});
  const [className, style] = card();
  const element = await render(page, { className, style });
  await expect(element).toHaveCSS('padding-left', '8px');
  await element.focus();
  await expect(element).toHaveCSS('padding-left', '8px');
  await element.evaluate((el) => el.classList.remove('active'));
  await expect(element).toHaveCSS('padding-left', '2px');
  await element.evaluate((el) => el.classList.remove('card'));
  await expect(page.locator('body > :focus')).toHaveCSS('padding-left', '6px');
});

test('an arbitrary shorthand replaces a composed longhand on the same condition', async ({
  page,
}) => {
  const card = css.compose({ '--{&.card}_padding-inline-start': '9px' } as {});
  const [original, defaults] = card();
  const before = await render(page, { className: original, style: defaults });
  await expect(before).toHaveCSS('padding-left', '9px');

  const [className, style] = card({
    style: { '--padding': '1px', '--{&.card}_padding': '4px' } as {},
  });
  const element = await render(page, { className, style });
  await expect(element).toHaveCSS('padding-left', '4px');
});

test('a more specific arbitrary shorthand beats a less specific longhand', async ({ page }) => {
  const element = await render(
    page,
    css({
      '--{&.card.active}_padding': '8px',
      '--{&.card}_padding-inline-start': '2px',
    } as {}),
    'card'
  );
  await expect(element).toHaveCSS('padding-left', '2px');
  await element.evaluate((el) => el.classList.add('active'));
  await expect(element).toHaveCSS('padding-left', '8px');
});

test('initial rolls back only the most specific arbitrary condition', async ({ page }) => {
  const element = await render(
    page,
    css({
      '--padding': '1px',
      '--{&.card}_padding': '2px',
      '--{&.card.active}_padding': 'initial',
    } as {})
  );
  await expect(element).toHaveCSS('padding-left', '2px');
});

test('a colliding class with a missing value preserves the previous condition', async ({
  page,
}) => {
  // These encoded property names hash to the same utility class.
  const other = css({ '--{&.cz8r}_padding': '9px' } as {});
  const props = css({
    '--padding': '1px',
    '--{&.c15dk}_padding': '8px',
    '--{&:where(.card)}_padding': '4px',
  } as {});
  expect(props.className?.split(' ')).toContain(other.className);
  const element = await render(page, props, 'card cz8r');
  await expect(element).toHaveCSS('padding-left', '4px');
});
