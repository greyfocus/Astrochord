import type { Page } from '@playwright/test';

/** Collects console errors and page errors; call it before `page.goto`. */
export function collectErrors(page: Page): string[] {
  const errors: string[] = [];

  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));

  return errors;
}

/** How many pixels the page is wider than the viewport; 0 or less means no overflow. */
export function horizontalOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}
