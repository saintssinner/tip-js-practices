// Рендер вывода docker ps в тёмном «терминале» и снимок экрана реальным Chrome.
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const ps = readFileSync('/tmp/docker-ps.txt', 'utf8').trimEnd().split('\n');
const header = ps[0];
const rows = ps.slice(1).filter(Boolean);

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const cells = (line) => line.split(/\t+/).map((c) => c.trim());
const widths = cells(header).map((_, i) => Math.max(...[header, ...rows].map((l) => cells(l)[i].length)));
const table = [header, ...rows].map((line, index) => {
  const parts = cells(line).map((c, i) => c.padEnd(widths[i]));
  const text = esc(parts.join('   '));
  if (index === 0) return `<span class="head">${text}</span>`;
  const name = cells(line)[0];
  return text.replace(esc(name), `<span class="name">${esc(name)}</span>`);
}).join('\n');

const html = `<!doctype html><html><head><meta charset="utf-8"><style>
  body { margin:0; background:#0C0C0C; }
  .term { display:inline-block; padding:18px 22px 20px; background:#0C0C0C; color:#CCCCCC;
          font:15px/1.35 'DejaVu Sans Mono', 'Liberation Mono', monospace; white-space: pre-wrap; }
  .cmd { color:#3B78FF; }
  .head { color:#F2F2F2; font-weight:700; }
  .name { color:#16C60C; }
  .prompt { color:#16C60C; }
</style></head><body><div class="term" id="term"><span class="prompt">runner@github-actions:~/work/tip-js-practices/tip-js-practices/practice-14$</span> <span class="cmd">docker ps</span>
${table}
</div></body></html>`;

import { writeFileSync } from 'node:fs';
writeFileSync('/tmp/shot.html', html);

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage', '--force-device-scale-factor=2'],
});
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 400, deviceScaleFactor: 2 });
await page.goto('file:///tmp/shot.html', { waitUntil: 'load' });
const el = await page.$('#term');
await el.screenshot({ path: '/tmp/docker-ps.png' });
await browser.close();
console.log('screenshot saved');
