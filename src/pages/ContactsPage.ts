import { Page } from 'puppeteer';
import { logger } from '../utils/logger';
import { delay } from '../utils/rateLimiter';
import { config } from '../config/config';

export class ContactsPage {
  constructor(private page: Page) {}

  async goto() {
    await this.page.goto(config.contactsUrl, { waitUntil: 'domcontentloaded' });
    try {
      await Promise.race([
        this.page.waitForSelector('[aria-label="Contacts"]', { timeout: 30000 }),
        this.page.waitForSelector('#identifierId, form[action*="ServiceLogin"], form[action*="signin"]', { timeout: 30000 }),
      ]);
    } catch (e) {
      throw new Error('Contacts did not load in time');
    }
    // If a generic sign-in form is visible, prompt to run setup-auth
    const loginForm = await this.page.$('#identifierId, form[action*="ServiceLogin"], form[action*="signin"]');
    if (loginForm) throw new Error('Not signed in. Please run `npm run setup-auth` to log in.');
    await this.page.waitForSelector('[aria-label="Contacts"]', { timeout: 30000 });
    logger.info('Contacts page loaded');
  }

  async assertLoaded() {
    const loaded = await this.page.$('[aria-label="Contacts"]');
    if (!loaded) throw new Error('Contacts page failed to load');
  }

  async filterByLabel(label: string) {
    await delay(); // to avoid throttling
    // If the left nav is collapsed, open the main menu first
    const menuBtn = await this.page.$('[aria-label="Main menu"], [aria-label="Main Menu"], [aria-label="Open navigation menu"]');
    if (menuBtn) {
      const existsBefore = await this.page.$(`a[title="${label}"]`);
      if (!existsBefore) {
        await (menuBtn as any).click();
        await this.page.waitForTimeout(800);
      }
    }
    // Prefer title attribute, then fall back to visible text/aria-label
    const selectorByTitle = `a[title="${label}"]`;
    const hasByTitle = await this.page.$(selectorByTitle);
    if (hasByTitle) {
      await this.page.click(selectorByTitle);
      await this.page.waitForTimeout(1500);
      return;
    }

    // Try matching the Contacts label card structure directly (icon 'label' + text in .hhIRA)
    const structureClicked = await this.page.evaluate((targetLabel) => {
      const norm = (s: string | null | undefined) => (s || '').trim().toLowerCase();
      function visible(el: Element) {
        const style = window.getComputedStyle(el as HTMLElement);
        const rect = (el as HTMLElement).getBoundingClientRect();
        return style && style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
      }
      const cards = Array.from(document.querySelectorAll('.DYhT6b')) as HTMLElement[];
      for (const card of cards) {
        const icon = card.querySelector('.XHQoM i') as HTMLElement | null;
        const textEl = card.querySelector('.hhIRA') as HTMLElement | null;
        if (icon && norm(icon.textContent) === 'label' && textEl && norm(textEl.textContent) === norm(targetLabel) && visible(card)) {
          const anchor = (card.closest('a') as HTMLElement) || card;
          anchor.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return true;
        }
      }
      return false;
    }, label);

    if (structureClicked) {
      await this.page.waitForTimeout(1500);
      return;
    }

    const clicked = await this.page.evaluate(async (targetLabel) => {
      function visible(el: Element) {
        const style = window.getComputedStyle(el as HTMLElement);
        const rect = (el as HTMLElement).getBoundingClientRect();
        return style && style.visibility !== 'hidden' && style.display !== 'none' && rect.width > 0 && rect.height > 0;
      }
      function findLabel(): HTMLElement | null {
        const byTitle = document.querySelector(`a[title="${targetLabel}"]`) as HTMLElement | null;
        if (byTitle && visible(byTitle)) return byTitle;
        const nodes = Array.from(document.querySelectorAll('a, button, div[role="link"], div[role="button"], span')) as HTMLElement[];
        return nodes.find(el => visible(el) && (el.textContent?.trim() === targetLabel || el.getAttribute('aria-label') === targetLabel || el.getAttribute('title') === targetLabel)) || null;
      }
      const container = (document.querySelector('[aria-label="Labels"]')
        || document.querySelector('nav')
        || document.querySelector('[role="navigation"]')
        || document.body) as HTMLElement;
      try { container.scrollTop = 0; } catch {}
      const maxSteps = 40, step = 250;
      for (let i = 0; i < maxSteps; i++) {
        const el = findLabel();
        if (el) {
          try { el.scrollIntoView({ block: 'center' }); } catch {}
          el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
          return true;
        }
        container.scrollBy(0, step);
        await new Promise(r => setTimeout(r, 150));
      }
      const el = findLabel();
      if (el) {
        try { el.scrollIntoView({ block: 'center' }); } catch {}
        el.dispatchEvent(new MouseEvent('click', { bubbles: true }));
        return true;
      }
      return false;
    }, label);

    if (!clicked) {
      throw new Error(`Label not found: ${label}`);
    }
    await this.page.waitForTimeout(1500);
  }

  async getContactNames(): Promise<string[]> {
    const rowSelector = '.zYQnTe';
    const nameWithinRow = '.pkxbt .AYDrSb[id]';

    const deadline = Date.now() + 30000;
    while (Date.now() < deadline) {
      const row = await this.page.$(rowSelector);
      if (row) break;
      const [emptyNode] = await this.page.$x(
        "//*[contains(translate(normalize-space(text()), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'no contacts') or contains(translate(normalize-space(text()), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'no results') or contains(translate(normalize-space(text()), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), 'nothing here')]"
      );
      if (emptyNode) return [];
      await this.page.waitForTimeout(500);
    }

    const rowsExist = await this.page.$(rowSelector);
    if (!rowsExist) return [];

    const names = await this.page.$$eval(rowSelector, rows =>
      (rows as Element[])
        .map(r => (r.querySelector('.pkxbt .AYDrSb[id]') as HTMLElement | null)?.textContent?.trim() || '')
        .filter(Boolean)
    );
    return names;
  }
}
