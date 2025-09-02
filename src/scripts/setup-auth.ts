import puppeteer from 'puppeteer';
import path from 'path';
import fs from 'fs';
import { config as appConfig } from '../config/config';

async function main() {
  // Ensure the user data directory exists so the login persists
  const wantFirefox = (process.env.BROWSER || '').toLowerCase() === 'firefox';
  const profileDir = path.resolve(wantFirefox ? '.auth-firefox' : '.auth');
  try {
    fs.mkdirSync(profileDir, { recursive: true });
  } catch {}

  console.log('\n=== Contacts Auth Setup ===');
  console.log(`- A ${wantFirefox ? 'Firefox' : 'Chrome'} window will open headful using profile at:`, profileDir);
  console.log('- Sign in to your account and complete any MFA.');
  console.log('- This script will detect when Contacts loads and close the browser.');
  console.log('- If not detected within 2 minutes, it will stop waiting.');
  console.log('');

  // Prefer system browser when available (more stable on macOS GUI)
  const systemChromePath = process.platform === 'darwin'
    ? '//'
    : process.platform === 'win32'
    ? '//'
    : '//';
  const systemFirefoxPath = process.platform === 'darwin'
    ? '/Applications/Firefox.app/Contents/MacOS/firefox'
    : process.platform === 'win32'
    ? 'C:\\Program Files\\Mozilla Firefox\\firefox.exe'
    : '/usr/bin/firefox';
  const hasSystemChrome = fs.existsSync(systemChromePath);
  const hasSystemFirefox = fs.existsSync(systemFirefoxPath);
  if (wantFirefox) {
    console.log(hasSystemFirefox
      ? `- Using system Firefox at: ${systemFirefoxPath}`
      : '- Using Puppeteer-managed Firefox (if installed)');
  } else {
    } 

  const browser = await puppeteer.launch({
    product: wantFirefox ? ('firefox' as any) : ('chrome' as any),
    headless: false,
    // Persist a separate profile per browser
    userDataDir: profileDir,
    dumpio: true,
    protocol: wantFirefox ? ('webDriverBiDi' as any) : undefined,
    env: { ...process.env, NO_PROXY: '127.0.0.1,localhost' },
    executablePath: wantFirefox
      ? undefined // use Puppeteer's managed Firefox build
      : (hasSystemChrome ? systemChromePath : undefined),
    args: wantFirefox
      ? []
      : [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-gpu',
          '--no-zygote',
          '--disable-dev-shm-usage',
          '--window-size=1280,900',
          '--proxy-server=direct://',
          '--proxy-bypass-list=*'
        ]
  });

  try {
    const page = await browser.newPage();
    await page.goto(appConfig.contactsUrl, { waitUntil: 'domcontentloaded' });

    const timeoutMs = 2 * 60 * 1000; // 2 minutes
    console.log('Waiting for Contacts to load (auto-closes on success, 2 min timeout)...');

    const deadline = Date.now() + timeoutMs;
    let lastLoginHintShown = 0;
    while (Date.now() < deadline) {
      const titleLooksRight = await page
        .title()
        .then(t => t.toLowerCase().includes('contacts'))
        .catch(() => false);

      const contactsVisible = await page.$('[aria-label="Contacts"], [aria-label="Create contact"], .zYQnTe');

      const onContactsDomain = (() => {
        try {
          const current = new URL(page.url());
          const target = new URL(appConfig.contactsUrl);
          return (
            current.hostname === target.hostname ||
            current.hostname.endsWith(`.${target.hostname}`)
          );
        } catch {
          return false;
        }
      })();

      const loginForm = await page.$('#identifierId, form[action*="ServiceLogin"], form[action*="signin"]');
      if (loginForm && Date.now() - lastLoginHintShown > 5000) {
        console.log('- Login page detected. Complete sign-in/MFA to continue...');
        lastLoginHintShown = Date.now();
      }

      if (onContactsDomain && (titleLooksRight || !!contactsVisible)) {
        console.log('\n✅ Contacts detected. Your session is saved. Closing browser...');
        await browser.close();
        console.log('Browser closed. You can now run `npm start`.');
        return;
      }

      await page.waitForTimeout(750);
    }

    console.warn('\n⏱️ Timed out waiting for Contacts. The window will remain open. Complete sign-in and rerun if needed.');
  } catch (err) {
    console.error('Setup-auth encountered an error:', err);
  } finally {
    // Intentionally do not auto-close here on timeout; only close on success above.
  }
}

main().catch(err => {
  console.error('Fatal error in setup-auth:', err);
  process.exit(1);
});
