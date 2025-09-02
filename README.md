# puppeteer-lab (ai experiment)

This is an learning experiment, to explore and exclusively use built-in code editor AI features to achieve a webdriver goal using front-end libraries I'm currently not familiar with (namely Puppeteer, TypeScript). 

## Project
Automates a browser to sign in to your contacts web app, navigate to one or more labels/folders, extract the visible contact names, and write them to CSV files under `output/`.

### Features
- Headful automation with Puppeteer (Firefox supported) and persistent profile
- Label/folder-based filtering and CSV export
- Configurable base URL and labels via `.env`
- Helpful logging and simple error handling
- TypeScript + Page Object Model (POM) layout

### Setup
```bash
cd puppeteer-lab
npm install
cp .env.example .env
# Edit .env and set at least:
#   CONTACTS_URL=  (base URL of your contacts web app)
#   LABELS=Friends,Colleagues  (comma‑separated)
```

### First‑time Sign‑in (Auth)
- Recommended (Firefox):
```bash
BROWSER=firefox HEADFUL=1 npm run setup-auth
```
This opens a browser window using a persistent profile (`.auth-firefox`). Sign in and complete any MFA. The script detects when the contacts app loads and closes the window automatically.

## Run the Exporter
```bash
BROWSER=firefox HEADFUL=1 npm start
```
For each label in `LABELS`, it navigates to the label, extracts names from the list, and writes `output/contacts-<label>.csv`.

## Troubleshooting
- Profile is “in use”: close any leftover windows. If needed, remove lock files in `.auth-firefox/Singleton*` and rerun.
- Label not found: ensure the label text in `.env` exactly matches what you see in the sidebar. In headful mode, the script pauses briefly to allow inspection.

## Security
- Sensitive files are ignored by Git via `.gitignore`:
  - `.env`, `.auth/`, `.auth-firefox/`, and CSV files in `output/`
- Keep credentials and exported data out of version control.

## Disclaimer
Use this project responsibly and only with accounts and data you are authorized to access. Respect the target site’s terms of service and rate limits.
