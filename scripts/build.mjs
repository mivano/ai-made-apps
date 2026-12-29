// Validates apps/*.json and generates a static site in dist/. No dependencies.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
const SCOPES = ['netherlands', 'global'];
const CATS = ['game', 'transport', 'entertainment', 'tool', 'education', 'other'];
const apps = readdirSync('apps').filter(f => f.endsWith('.json')).map(f => ({ f, ...JSON.parse(readFileSync(`apps/${f}`, 'utf8')) }));
let bad = 0;
for (const a of apps) {
  const err = [];
  if (a.f !== `${a.slug}.json`) err.push('filename must equal slug');
  for (const k of ['slug', 'name', 'url', 'category']) if (!a[k]) err.push(`missing ${k}`);
  for (const k of ['tagline', 'description']) if (!a[k]?.en) err.push(`missing ${k}.en`);
  if (!SCOPES.includes(a.scope)) err.push(`scope must be one of ${SCOPES}`);
  if (a.url && !/^https:\/\//.test(a.url)) err.push('url must be https');
  if (!CATS.includes(a.category)) err.push(`category must be one of ${CATS}`);
  if (a.screenshot && !existsSync(a.screenshot)) err.push(`screenshot not found: ${a.screenshot}`);
  if (err.length) { bad++; console.error(`✗ ${a.f}: ${err.join('; ')}`); }
}
if (bad) process.exit(1);
apps.sort((a, b) => a.name.localeCompare(b.name));
const e = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/screenshots', { recursive: true });
if (existsSync('screenshots')) cpSync('screenshots', 'dist/screenshots', { recursive: true });
writeFileSync('dist/apps.json', JSON.stringify(apps.map(({ f, ...a }) => a), null, 2));
const cards = apps.map(a => {
  const host = new URL(a.url).host;
  const srcs = (a.data_sources || []).map(s => s.name).join(', ');
  return `<article class="card" data-cat="${e(a.category)}" data-scope="${a.scope}" data-q="${e([a.name, a.tagline.en, a.tagline.nl, ...(a.tags || []), a.region].join(' ').toLowerCase())}">
  <a href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank">${a.screenshot ? `<img loading="lazy" src="${e(a.screenshot)}" alt="Screenshot of ${e(a.name)}">` : ''}</a>
  <div class="body"><h2><a href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank">${e(a.name)}</a></h2>
  <p class="tag">${e(a.tagline.en)}</p><p>${e(a.description.en)}</p>
  <p class="meta"><span class="pill flag">${a.scope === 'netherlands' ? '🇳🇱 Netherlands' : '🌍 Global'}</span><span class="pill">${e(a.category)}</span>${a.region ? `<span class="pill">${e(a.region)}</span>` : ''}${(a.tags || []).map(t => `<span class="pill ghost">#${e(t)}</span>`).join('')}</p>
  ${srcs ? `<p class="src">Data: ${e(srcs)}</p>` : ''}<p class="src">${e(host)}</p></div></article>`;
}).join('\n');
const cats = [...new Set(apps.map(a => a.category))];
writeFileSync('dist/index.html', `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>(function(){var s=localStorage.getItem('theme');document.documentElement.dataset.theme=s||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light')})()</script>
<title>AI Made Apps: a showcase of what you can build in days</title>
<meta name="description" content="A curated showcase of small web apps built with AI (Claude, ChatGPT and more), many on public Dutch data. ${apps.length} apps and growing.">
<link rel="canonical" href="https://aimadeapps.com/">
<meta property="og:type" content="website"><meta property="og:url" content="https://aimadeapps.com/"><meta property="og:title" content="AI Made Apps">
<meta property="og:description" content="Small web apps people built with AI in a few days, many on public Dutch data.">
<meta property="og:image" content="https://aimadeapps.com/screenshots/amsterdam-schaatsen.jpg"><meta name="twitter:card" content="summary_large_image">
<style>
:root{color-scheme:light;--bg:#fafaf7;--fg:#1b1b1b;--card:#fff;--mut:#666;--ac:#e8590c;--bd:#e3e3dc}
:root[data-theme=dark]{color-scheme:dark;--bg:#111;--fg:#eee;--card:#1b1b1b;--mut:#999;--bd:#2c2c2c}
*{box-sizing:border-box}body{margin:0;font:16px/1.5 system-ui,sans-serif;background:var(--bg);color:var(--fg)}
header,main,footer{max-width:1100px;margin:auto;padding:1rem 1.25rem}h1{font-size:2.2rem;margin:.5rem 0}header p{color:var(--mut);max-width:60ch}
.bar{display:flex;gap:.5rem;flex-wrap:wrap;margin:1rem 0}input{flex:1;min-width:200px;padding:.6rem .8rem;border:1px solid var(--bd);border-radius:8px;background:var(--card);color:var(--fg);font:inherit}
button{padding:.5rem .9rem;border:1px solid var(--bd);border-radius:999px;background:var(--card);color:var(--fg);cursor:pointer;font:inherit}button[aria-pressed=true]{background:var(--ac);border-color:var(--ac);color:#fff}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(310px,1fr));gap:1.25rem}
.card{background:var(--card);border:1px solid var(--bd);border-radius:12px;overflow:hidden;display:flex;flex-direction:column}.card img{width:100%;aspect-ratio:16/10;object-fit:cover;display:block;background:#222}
.body{padding:1rem}h2{margin:0 0 .25rem;font-size:1.15rem}a{color:inherit}h2 a:hover{color:var(--ac)}.tag{font-weight:600;margin:.2rem 0}.body p{margin:.4rem 0}
.pill{display:inline-block;font-size:.75rem;padding:.1rem .55rem;border-radius:999px;background:var(--ac);color:#fff;margin:0 .3rem .3rem 0}.sep{width:1px;background:var(--bd);margin:0 .25rem}.pill.flag{background:#2b6cb0}.pill.ghost{background:none;color:var(--mut);border:1px solid var(--bd)}.src{font-size:.8rem;color:var(--mut)}
a.cta{color:var(--ac);font-weight:600;text-decoration:none}a.cta:hover{text-decoration:underline}
#theme{float:right;margin-top:.5rem;font-size:1.1rem;line-height:1;padding:.5rem .7rem}
[hidden]{display:none!important}
</style></head><body>
<header><button id="theme" aria-label="Toggle dark mode" title="Toggle light/dark"></button><h1>AI Made Apps</h1><p>Small web apps that people built with AI in a few days, many on public data. Skate Amsterdam's canals, ride live trains in 3D, walk the Enterprise-D. Proof of how easy it has become to build something remarkable. All in one place. <a class=\"cta\" href=\"https://github.com/mivano/ai-made-apps/issues/new?template=suggest-an-app.md\" rel=\"noopener\">Know another? Suggest it</a>.</p>
<div class="bar"><input id="q" type="search" placeholder="Search ${apps.length} apps…" aria-label="Search">
</div><div class="bar" id="fs"><button data-k="scope" data-v="" aria-pressed="true">All</button><button data-k="scope" data-v="netherlands" aria-pressed="false">🇳🇱 Netherlands</button><button data-k="scope" data-v="global" aria-pressed="false">🌍 Global</button><span class="sep"></span><button data-k="cat" data-v="" aria-pressed="true">Any type</button>${cats.map(c => `<button data-k="cat" data-v="${e(c)}" aria-pressed="false">${e(c)}</button>`).join('')}</div></header>
<main><div class="grid" id="g">
${cards}
</div></main>
<footer><p><a class="cta" href="https://github.com/mivano/ai-made-apps/issues/new?template=suggest-an-app.md" rel="noopener">+ Suggest an app</a></p><p class="src">Screenshots and descriptions belong to the respective makers. <a href="https://github.com/mivano/ai-made-apps">Add an app or fix an entry on GitHub</a> · <a href="apps.json">apps.json</a></p></footer>
<script>
document.addEventListener('click',e=>{const a=e.target.closest('a[data-slug]');if(a&&navigator.sendBeacon)navigator.sendBeacon('/api/click',JSON.stringify({slug:a.dataset.slug}))});
const tb=document.getElementById('theme'),root=document.documentElement;function ti(){tb.textContent=root.dataset.theme==='dark'?'☀️':'🌙'}ti();tb.onclick=()=>{root.dataset.theme=root.dataset.theme==='dark'?'light':'dark';localStorage.setItem('theme',root.dataset.theme);ti()};
const g=document.getElementById('g'),q=document.getElementById('q'),sel={scope:'',cat:''};
function f(){const t=q.value.toLowerCase();for(const c of g.children)c.hidden=!((!sel.cat||c.dataset.cat===sel.cat)&&(!sel.scope||c.dataset.scope===sel.scope)&&c.dataset.q.includes(t))}
q.oninput=f;document.querySelectorAll('#fs button').forEach(b=>b.onclick=()=>{sel[b.dataset.k]=b.dataset.v;document.querySelectorAll('#fs button').forEach(x=>{if(x.dataset.k===b.dataset.k)x.setAttribute('aria-pressed',x===b)});f()});
</script></body></html>`);
writeFileSync('dist/robots.txt', 'User-agent: *\nAllow: /\nSitemap: https://aimadeapps.com/sitemap.xml\n');
writeFileSync('dist/sitemap.xml', '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://aimadeapps.com/</loc></url></urlset>');
console.log(`built ${apps.length} apps -> dist/`);
