import { launchBrowser } from './auth';
import { ContactsPage } from './pages/ContactsPage';
import { writeContactsToCSV } from './utils/csvWriter';
import { logger } from './utils/logger';
import { config } from './config/config';

(async () => {
  try {
    const browser = await launchBrowser();
    const page = await browser.newPage();

    const contactsPage = new ContactsPage(page);
    await contactsPage.goto();
    await contactsPage.assertLoaded();

    const labels = config.labels.filter(l => l.length > 0);
    if (labels.length === 0) {
      logger.warn('No labels specified. Set LABELS in .env (comma-separated). Example: LABELS=Friends,Colleagues');
      await browser.close();
      process.exit(0);
    }
    for (const label of labels) {
      const trimmed = label.trim();
      logger.info(`Processing label: ${trimmed}`);
      try {
        await contactsPage.filterByLabel(trimmed);
      } catch (e: any) {
        const msg = String(e?.message || e);
        logger.warn(`Label not found: ${trimmed}`);
        if (process.env.HEADFUL === '1' || process.env.HEADFUL === 'true') {
          logger.warn('Pausing 20 seconds for troubleshooting (label not found)...');
          await new Promise(resolve => setTimeout(resolve, 20 * 1000));
        }
        continue;
      }
      const names = await contactsPage.getContactNames();
      await writeContactsToCSV(trimmed, names);
    }

    await browser.close();
  } catch (error) {
    logger.error('Unhandled error:', error);
    process.exit(1);
  }
})();
