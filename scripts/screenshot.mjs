// Usage: node scripts/screenshot.mjs [slug ...]   (no args = all apps)
import { chromium } from 'playwright';
import { readdirSync, readFileSync } from 'node:fs';
const only = process.argv.slice(2);
const apps = readdirSync('apps').filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(`apps/${f}`, 'utf8')))
  .filter(a => !only.length || only.includes(a.slug));
const browser = await chromium.launch();
for (const a of apps) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  try {
    await page.goto(a.url, { waitUntil: 'load', timeout: 45000 });
    // dismiss common cookie/consent buttons
    for (const t of ['No thanks', 'Nee', 'No', 'Accept', 'OK', 'Akkoord']) {
      await page.getByRole('button', { name: t, exact: true }).first().click({ timeout: 500 }).catch(() => {});
    }
    await page.waitForTimeout(Number(process.env.WAIT||9000)); // let 3D scenes / data load
    if (!process.env.NOESC) await page.keyboard.press('Escape').catch(() => {}); await page.waitForTimeout(800);
    await page.screenshot({ path: `screenshots/${a.slug}.jpg`, type: 'jpeg', quality: 80, timeout: 120000 });
    console.log('ok', a.slug);
  } catch (e) { console.log('FAIL', a.slug, e.message); }
  await page.close();
}
await browser.close();
