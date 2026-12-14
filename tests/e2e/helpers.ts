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

/** Counts the `AudioContext`s the page creates and keeps the latest as `window.__context`. */
export async function countAudioContexts(page: Page): Promise<void> {
  await page.addInitScript(() => {
    const w = window as unknown as {
      __contexts: number;
      __context: AudioContext;
      AudioContext: typeof AudioContext;
    };
    const Original = w.AudioContext;

    w.__contexts = 0;
    w.AudioContext = class extends Original {
      constructor(options?: AudioContextOptions) {
        super(options);
        w.__contexts += 1;
        w.__context = this;
      }
    };
  });
}

export function contextCount(page: Page): Promise<number> {
  return page.evaluate(() => (window as unknown as { __contexts: number }).__contexts);
}

/** The most chords a progression holds; the state module's cap, pinned by a unit test. */
export const MAX_CHORDS = 8;

/** The button with exactly this accessible name. */
export function button(page: Page, name: string) {
  return page.getByRole('button', { name, exact: true });
}

/** Presses the button with exactly this accessible name. */
export async function tap(page: Page, name: string): Promise<void> {
  await button(page, name).click();
}

/** The chips of the progression, apart from the lists of the views below it. */
export function progressionChips(page: Page) {
  return page.getByLabel('Your progression').getByRole('listitem');
}
