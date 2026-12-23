import fs from 'node:fs';
const d = JSON.parse(fs.readFileSync('./dist/icons.json', 'utf8'));
for (const n of ['google-chrome', 'triangle-down-filled', 'excel-spreadsheet-outlined', 'mic-outlined']) {
  const b = d.icons[n].body;
  const fills = [...new Set(b.match(/fill="[^"]*"/g) || [])];
  console.log(n, '| fills:', JSON.stringify(fills), '| len', b.length);
  console.log('   ', b.slice(0, 160));
}
