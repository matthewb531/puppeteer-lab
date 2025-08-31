import fs from 'fs';
import path from 'path';
import { createObjectCsvWriter } from 'csv-writer';

export async function writeContactsToCSV(label: string, names: string[]) {
  const filename = `contacts-${label}.csv`;
  const outputDir = path.resolve('output');

  // Ensure the output directory exists to avoid ENOENT
  await fs.promises.mkdir(outputDir, { recursive: true });

  const writer = createObjectCsvWriter({
    path: path.join(outputDir, filename),
    header: [{ id: 'name', title: 'Name' }],
  });

  await writer.writeRecords(names.map(name => ({ name })));
}
