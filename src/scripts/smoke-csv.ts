import { writeContactsToCSV } from '../utils/csvWriter';

async function main() {
  console.log('Writing smoke CSV to output/...');
  await writeContactsToCSV('smoke', ['Alice', 'Bob']);
  console.log('Done.');
}

main().catch(err => {
  console.error('Smoke CSV failed:', err);
  process.exit(1);
});

