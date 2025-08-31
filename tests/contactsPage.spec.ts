import { launchBrowser } from '../src/auth';
import { ContactsPage } from '../src/pages/ContactsPage';

test('should load contacts page', async () => {
  const browser = await launchBrowser();
  const page = await browser.newPage();
  const contacts = new ContactsPage(page);

  await contacts.goto();
  await contacts.assertLoaded();

  await browser.close();
});
