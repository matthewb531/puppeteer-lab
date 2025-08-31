import puppeteer, { Browser } from 'puppeteer';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

export async function launchBrowser(): Promise<Browser> {
  const wantFirefox = (process.env.BROWSER || '').toLowerCase() === 'firefox';

  // Prefer system browser when available for stability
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

  const hasSystemChrome = Boolean(systemChromePath && fs.existsSync(systemChromePath));
  const hasSystemFirefox = fs.existsSync(systemFirefoxPath);

  const headful = process.env.HEADFUL === '1' || process.env.HEADFUL === 'true';
  const headless = wantFirefox ? !headful : (headful ? false : ('new' as any));

  const product = wantFirefox ? 'firefox' : 'chrome';
  // For Firefox, prefer Puppeteer-managed binary; don't force system path.
  const executablePath = wantFirefox
    ? undefined
    : (hasSystemChrome ? systemChromePath : undefined);

  return puppeteer.launch({
    product: product as any,
    headless,
    // Persist browser-specific profiles
    userDataDir: wantFirefox ? path.resolve('.auth-firefox') : path.resolve('.auth'),
    dumpio: true,
    env: { ...process.env, NO_PROXY: '127.0.0.1,localhost' },
    executablePath,
    protocol: wantFirefox ? ('webDriverBiDi' as any) : undefined,
    args: wantFirefox
      ? []
      : [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-gpu',
          '--no-zygote',
          '--disable-dev-shm-usage',
          '--proxy-server=direct://',
          '--proxy-bypass-list=*'
        ]
  });
}
