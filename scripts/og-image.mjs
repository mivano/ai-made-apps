// Generates assets/og.jpg (1200x630 share image) from the screenshots. Run: node scripts/og-image.mjs
import { chromium } from 'playwright';
import { readFileSync, mkdirSync } from 'node:fs';
const pick = ['amsterdam-schaatsen', 'ovnl', 'domstad-online', 'pocket-city', 'enterprise-d-walkthrough', 'gaspeil'];
const img = s => `data:image/jpeg;base64,${readFileSync(`screenshots/${s}.jpg`).toString('base64')}`;
const html = `<html><body style="margin:0;width:1200px;height:630px;background:#111;color:#fff;font-family:-apple-system,'Segoe UI',system-ui,sans-serif;display:flex;overflow:hidden">
<div style="width:470px;padding:60px 0 60px 64px;display:flex;flex-direction:column;justify-content:center;box-sizing:border-box">
<div style="font-size:84px;font-weight:800;line-height:.98;letter-spacing:-2px">AI Made<br>Apps</div>
<div style="font-size:28px;line-height:1.35;color:#c9c9c9;margin-top:28px">Games, 3D maps and data sites built with AI in hours or days.</div>
<div style="font-size:30px;font-weight:700;color:#fb923c;margin-top:36px">aimadeapps.com</div></div>
<div style="flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:repeat(3,1fr);gap:14px;padding:30px 30px 30px 10px">
${pick.map(s => `<div style="border-radius:14px;overflow:hidden;background:#222;border:1px solid #333"><img src="${img(s)}" style="width:100%;height:100%;object-fit:cover;display:block"></div>`).join('')}
</div></body></html>`;
mkdirSync('assets', { recursive: true });
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html); await p.waitForTimeout(500);
await p.screenshot({ path: 'assets/og.jpg', type: 'jpeg', quality: 88 }); await b.close(); console.log('assets/og.jpg');
