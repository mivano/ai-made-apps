// Validates apps/*.json and generates the static site into dist/. No dependencies.
// Output: index.html, apps/<slug>/index.html, apps.json, feed.xml, sitemap.xml, robots.txt + static assets.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';

const ORIGIN = 'https://aimadeapps.com';
const REPO = 'https://github.com/mivano/ai-made-apps';
const SUGGEST = `${REPO}/issues/new?template=suggest-an-app.md`;
const SCOPES = ['netherlands', 'global'];
const CATS = {
  game: { en: 'Game', nl: 'Spel' },
  transport: { en: 'Transport', nl: 'Vervoer' },
  entertainment: { en: 'Entertainment', nl: 'Entertainment' },
  data: { en: 'Data', nl: 'Data' },
  tool: { en: 'Tool', nl: 'Tool' },
  education: { en: 'Education', nl: 'Onderwijs' },
  other: { en: 'Other', nl: 'Overig' },
};
const SCOPE_LABEL = { netherlands: { en: 'Netherlands', nl: 'Nederland' }, global: { en: 'Global', nl: 'Wereldwijd' } };
const UI = {
  en: {
    intro: "Small web apps that people built with AI in a few hours or days, many on public data. Skate Amsterdam's canals, ride live trains in 3D, check the gas storage. Proof of how easy it has become to build something remarkable. All in one place.",
    suggestLead: 'Know another?', suggestLink: 'Suggest it', search: 'Search apps…', all: 'All', anyType: 'Any type',
    sortLabel: 'Sort', newest: 'Newest first', az: 'A to Z', count: '{n} apps', none: 'No apps match these filters.', clear: 'Clear filters',
    tagFilter: 'Tag', moreInfo: 'More info', back: 'Back', visit: 'Open app', share: 'Share', copied: 'Link copied',
    madeBy: 'Made by', builtWith: 'Built with', by: 'by', builtWithShort: 'built with', ai: 'AI', dataSources: 'Data sources', tags: 'Tags',
    region: 'Region', languages: 'Languages', added: 'Added', details: 'Details page', allApps: 'All apps',
    confirmed: 'Confirmed by the maker or a source', unconfirmed: 'AI claim not confirmed yet', none2: 'None listed', unknown: 'Unknown',
    footer: 'Screenshots and descriptions belong to the makers.', suggestFooter: 'Suggest an app', theme: 'Toggle light/dark', lang: 'Language',
    filters: 'Filters', makerUnknown: 'Maker not listed',
  },
  nl: {
    intro: 'Kleine web-apps die mensen met AI in een paar uur of dagen bouwden, veel met open data. Schaats over de Amsterdamse grachten, rijd mee met live treinen in 3D, bekijk de gasvoorraad. Het bewijs hoe makkelijk het is geworden om iets bijzonders te bouwen. Alles op één plek.',
    suggestLead: 'Ken je er nog een?', suggestLink: 'Meld hem aan', search: 'Zoek apps…', all: 'Alles', anyType: 'Alle soorten',
    sortLabel: 'Sorteer', newest: 'Nieuwste eerst', az: 'A tot Z', count: '{n} apps', none: 'Geen apps gevonden met deze filters.', clear: 'Filters wissen',
    tagFilter: 'Tag', moreInfo: 'Meer info', back: 'Terug', visit: 'Open app', share: 'Delen', copied: 'Link gekopieerd',
    madeBy: 'Gemaakt door', builtWith: 'Gebouwd met', by: 'door', builtWithShort: 'gebouwd met', ai: 'AI', dataSources: 'Databronnen', tags: 'Tags',
    region: 'Regio', languages: 'Talen', added: 'Toegevoegd', details: 'Detailpagina', allApps: 'Alle apps',
    confirmed: 'Bevestigd door de maker of een bron', unconfirmed: 'AI-claim nog niet bevestigd', none2: 'Geen vermeld', unknown: 'Onbekend',
    footer: 'Screenshots en beschrijvingen zijn van de makers.', suggestFooter: 'Meld een app aan', theme: 'Licht/donker wisselen', lang: 'Taal',
    filters: 'Filters', makerUnknown: 'Maker niet vermeld',
  },
};

// ---------- load + validate ----------
const apps = readdirSync('apps').filter(f => f.endsWith('.json')).map(f => ({ f, ...JSON.parse(readFileSync(`apps/${f}`, 'utf8')) }));
let bad = 0;
for (const a of apps) {
  const err = [];
  if (a.f !== `${a.slug}.json`) err.push('filename must equal slug');
  if (!/^[a-z0-9-]+$/.test(a.slug || '')) err.push('slug must be lowercase a-z, 0-9, -');
  for (const k of ['slug', 'name', 'url', 'category', 'added']) if (!a[k]) err.push(`missing ${k}`);
  for (const k of ['tagline', 'description']) if (!a[k]?.en) err.push(`missing ${k}.en`);
  if (a.url && !/^https:\/\//.test(a.url)) err.push('url must be https');
  if (!CATS[a.category]) err.push(`category must be one of ${Object.keys(CATS)}`);
  if (!SCOPES.includes(a.scope)) err.push(`scope must be one of ${SCOPES}`);
  if (a.added && isNaN(Date.parse(a.added))) err.push('added must be an ISO date');
  for (const t of a.tags || []) if (!/^[a-z0-9-]+$/.test(t)) err.push(`tag "${t}" must be lowercase a-z, 0-9, -`);
  if (a.screenshot && !existsSync(a.screenshot)) err.push(`screenshot not found: ${a.screenshot}`);
  if (err.length) { bad++; console.error(`✗ ${a.f}: ${err.join('; ')}`); }
}
if (bad) process.exit(1);
apps.sort((a, b) => Date.parse(b.added) - Date.parse(a.added) || a.name.localeCompare(b.name)); // newest first

// ---------- helpers ----------
const e = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bi = (en, nl) => `<span data-l="en">${en}</span><span data-l="nl">${nl ?? en}</span>`; // pre-escaped inputs
const ui = k => bi(e(UI.en[k]), e(UI.nl[k]));
const txt = o => bi(e(o.en), e(o.nl || o.en));
const attrs = map => `data-i18n-attrs="${e(JSON.stringify({ en: Object.fromEntries(Object.entries(map).map(([a, key]) => [a, UI.en[key]])), nl: Object.fromEntries(Object.entries(map).map(([a, key]) => [a, UI.nl[key]])) }))}"`;
const day = iso => iso.slice(0, 10);
const catLabel = c => bi(e(CATS[c].en), e(CATS[c].nl));
const scopeLabel = s => bi(e(SCOPE_LABEL[s].en), e(SCOPE_LABEL[s].nl));
const pageUrl = a => `${ORIGIN}/apps/${a.slug}/`;
const imgUrl = a => (a.screenshot ? `${ORIGIN}/${a.screenshot}` : `${ORIGIN}/og.jpg`);
const maker = a => {
  const n = a.author?.name;
  if (!n) return '';
  return a.author.url ? `<a href="${e(a.author.url)}" rel="noopener" target="_blank">${e(n)}</a>` : e(n);
};
const toolText = a => (a.built_with_ai?.tool ? e(a.built_with_ai.tool) : bi('AI', 'AI'));
const check = a => (a.built_with_ai?.verified ? ` <span class="chk" role="img" ${attrs({ title: 'confirmed', 'aria-label': 'confirmed' })}>✓</span>` : '');
const byline = a => {
  const who = maker(a);
  return `${who ? `${ui('by')} ${who} · ` : ''}${ui('builtWithShort')} ${toolText(a)}${check(a)}`;
};
const filterBtn = (k, v, inner, cls = '') => `<button type="button" class="${cls}" data-fk="${k}" data-fv="${e(v)}" aria-pressed="false">${inner}</button>`;

// ---------- page shell ----------
function shell({ title, desc, canonical, image, body, ld, extraHead = '', script = '' }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script>(function(){var d=document.documentElement,s=localStorage.getItem('theme');d.dataset.theme=s||(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var q=new URLSearchParams(location.search).get('lang'),l=localStorage.getItem('lang'),n=(navigator.languages||[navigator.language||'en']).some(function(x){return /^nl\\b/i.test(x)});d.lang=(q==='nl'||q==='en')?q:(l==='nl'||l==='en')?l:(n?'nl':'en')})()</script>
<title>${e(title)}</title>
<meta name="description" content="${e(desc)}">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="alternate" type="application/atom+xml" title="AI Made Apps" href="/feed.xml">
<link rel="alternate" type="application/json" title="apps.json" href="/apps.json">
<meta property="og:type" content="website"><meta property="og:site_name" content="AI Made Apps"><meta property="og:url" content="${canonical}">
<meta property="og:title" content="${e(title)}"><meta property="og:description" content="${e(desc)}">
<meta property="og:image" content="${image}"><meta property="og:image:width" content="${image.endsWith('og.jpg') ? 1200 : 1280}"><meta property="og:image:height" content="${image.endsWith('og.jpg') ? 630 : 800}">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${e(title)}"><meta name="twitter:description" content="${e(desc)}"><meta name="twitter:image" content="${image}">
<script>window.UI=${JSON.stringify(UI).replace(/</g, '\\u003c')}</script>
<link rel="stylesheet" href="/style.css">
${extraHead}
<script type="application/ld+json">${JSON.stringify(ld).replace(/</g, '\\u003c')}</script>
</head><body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><a class="brand" href="/">AI Made Apps</a>
<div class="tools"><div class="langs" role="group" ${attrs({ 'aria-label': 'lang' })}><button type="button" data-lang="nl" aria-pressed="false">NL</button><button type="button" data-lang="en" aria-pressed="true">EN</button></div>
<button id="theme" type="button" ${attrs({ 'aria-label': 'theme', title: 'theme' })}></button></div></header>
${body}
<footer><p><a class="cta" href="${SUGGEST}" rel="noopener">+ ${ui('suggestFooter')}</a></p>
<p class="src">${ui('footer')} · <a href="${REPO}">GitHub</a> · <a href="/apps.json">apps.json</a> · <a href="/feed.xml">Atom feed</a></p></footer>
<script src="/common.js"></script>${script}
</body></html>`;
}

// ---------- home ----------
const dataQ = a => [a.name, a.tagline.en, a.tagline.nl, a.description.en, a.description.nl, ...(a.tags || []), a.region, a.author?.name, a.built_with_ai?.tool, CATS[a.category].en, CATS[a.category].nl, SCOPE_LABEL[a.scope].en, SCOPE_LABEL[a.scope].nl, ...(a.data_sources || []).map(s => s.name)].filter(Boolean).join(' ').toLowerCase();

function card(a) {
  const tags = a.tags || [];
  const srcs = (a.data_sources || []).map(s => (s.url ? `<a href="${e(s.url)}" rel="noopener" target="_blank">${e(s.name)}</a>` : e(s.name)));
  const b = a.built_with_ai || {};
  const img = a.screenshot ? `<img loading="lazy" src="/${e(a.screenshot)}" width="1280" height="800" alt="Screenshot of ${e(a.name)}">` : '';
  return `<article class="card" id="${e(a.slug)}" data-slug="${e(a.slug)}" data-cat="${e(a.category)}" data-scope="${a.scope}" data-added="${e(a.added)}" data-name="${e(a.name.toLowerCase())}" data-tags="|${tags.join('|')}|" data-q="${e(dataQ(a))}">
<div class="flip">
<div class="face front">
  <a class="shot" href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank" tabindex="-1" aria-hidden="true">${img}</a>
  <div class="body">
    <h2><a href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank">${e(a.name)}</a></h2>
    <p class="tag">${txt(a.tagline)}</p>
    <p class="by">${byline(a)}</p>
    <p class="meta">${filterBtn('scope', a.scope, `${a.scope === 'netherlands' ? '🇳🇱 ' : '🌍 '}${scopeLabel(a.scope)}`, 'pill flag')}${filterBtn('cat', a.category, catLabel(a.category), 'pill')}${tags.slice(0, 3).map(t => filterBtn('tag', t, `#${e(t)}`, 'pill ghost')).join('')}</p>
    <p class="actions"><a class="btn primary" href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank">${ui('visit')} ↗</a><a class="btn more" href="/apps/${e(a.slug)}/" aria-expanded="false" aria-controls="back-${e(a.slug)}">${ui('moreInfo')}</a></p>
  </div>
</div>
<div class="face back" id="back-${e(a.slug)}" inert aria-hidden="true">
  <div class="body">
    <h2>${e(a.name)}</h2>
    <p>${txt(a.description)}</p>
    <dl>
      <dt>${ui('madeBy')}</dt><dd>${maker(a) || `<span class="mut">${ui('makerUnknown')}</span>`}</dd>
      <dt>${ui('builtWith')}</dt><dd>${toolText(a)} <span class="mut">· ${b.verified ? ui('confirmed') : ui('unconfirmed')}</span></dd>
      ${a.region ? `<dt>${ui('region')}</dt><dd>${e(a.region)}</dd>` : ''}
      <dt>${ui('dataSources')}</dt><dd>${srcs.length ? srcs.join(', ') : `<span class="mut">${ui('none2')}</span>`}</dd>
      ${a.languages?.length ? `<dt>${ui('languages')}</dt><dd>${a.languages.map(l => e(l.toUpperCase())).join(' · ')}</dd>` : ''}
      <dt>${ui('added')}</dt><dd>${day(a.added)}</dd>
    </dl>
    <p class="meta">${tags.map(t => filterBtn('tag', t, `#${e(t)}`, 'pill ghost')).join('')}</p>
    <p class="actions"><a class="btn primary" href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank">${ui('visit')} ↗</a>
    <button type="button" class="btn" data-share data-url="${pageUrl(a)}" data-title="${e(a.name)}"><span class="lbl">${ui('share')}</span><span class="ok">${ui('copied')}</span></button>
    <a class="btn" href="/apps/${e(a.slug)}/">${ui('details')}</a>
    <button type="button" class="btn back-btn">${ui('back')}</button></p>
  </div>
</div>
</div>
</article>`;
}

const catsUsed = Object.keys(CATS).filter(c => apps.some(a => a.category === c));
const homeBody = `<main id="main">
<section class="hero"><h1>AI Made Apps</h1><p class="intro">${ui('intro')} <a class="cta" href="${SUGGEST}" rel="noopener">${ui('suggestLead')} ${ui('suggestLink')}</a></p></section>
<section class="controls" aria-label="Filters">
<div class="row"><input id="q" type="search" ${attrs({ placeholder: 'search', 'aria-label': 'search' })} placeholder="${e(UI.en.search)}">
<label class="sortl"><span>${ui('sortLabel')}</span><select id="sort"><option value="newest">${UI.en.newest} / ${UI.nl.newest}</option><option value="az">${UI.en.az} / ${UI.nl.az}</option></select></label></div>
<div class="row" id="fs" role="group">
${filterBtn('scope', '', ui('all'))}${SCOPES.map(s => filterBtn('scope', s, `${s === 'netherlands' ? '🇳🇱 ' : '🌍 '}${scopeLabel(s)}`)).join('')}<span class="sep"></span>
${filterBtn('cat', '', ui('anyType'))}${catsUsed.map(c => filterBtn('cat', c, catLabel(c))).join('')}</div>
<div class="row status"><span id="count" aria-live="polite"></span><span id="active"></span></div>
</section>
<div class="grid" id="g">
${apps.map(card).join('\n')}
</div>
<p id="empty" hidden>${ui('none')} <button type="button" class="btn" id="reset">${ui('clear')}</button></p>
</main>`;

const homeLd = {
  '@context': 'https://schema.org', '@type': 'CollectionPage', name: 'AI Made Apps', url: ORIGIN + '/',
  description: 'Small web apps that people built with AI in a few hours or days, many on public data.', inLanguage: ['en', 'nl'],
  mainEntity: { '@type': 'ItemList', numberOfItems: apps.length, itemListElement: apps.map((a, i) => ({ '@type': 'ListItem', position: i + 1, url: pageUrl(a), name: a.name })) },
};
const HOME_DESC = `A showcase of ${apps.length} small web apps built with AI in hours or days, many on public (Dutch) data. Games, 3D maps, live data and more, all in the browser.`;

// ---------- detail pages ----------
const GENRE = { game: 'GameApplication', transport: 'TravelApplication', entertainment: 'EntertainmentApplication', data: 'DataVisualizationApplication', tool: 'UtilitiesApplication', education: 'EducationalApplication', other: 'WebApplication' };
function detail(a) {
  const b = a.built_with_ai || {};
  const srcs = (a.data_sources || []).map(s => (s.url ? `<a href="${e(s.url)}" rel="noopener" target="_blank">${e(s.name)}</a>` : e(s.name)) + (s.license ? ` <span class="mut">(${e(s.license)})</span>` : ''));
  const body = `<main id="main" class="detail">
<p><a href="/">← ${ui('allApps')}</a></p>
<div class="dgrid">
<a class="dshot" href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank">${a.screenshot ? `<img src="/${e(a.screenshot)}" width="1280" height="800" alt="Screenshot of ${e(a.name)}">` : ''}</a>
<div>
<h1>${e(a.name)}</h1>
<p class="tag lead">${txt(a.tagline)}</p>
<p class="meta"><a class="pill flag" href="/?scope=${a.scope}">${a.scope === 'netherlands' ? '🇳🇱 ' : '🌍 '}${scopeLabel(a.scope)}</a><a class="pill" href="/?cat=${a.category}">${catLabel(a.category)}</a></p>
<p>${txt(a.description)}</p>
<p class="actions"><a class="btn primary" href="${e(a.url)}" data-slug="${e(a.slug)}" rel="noopener" target="_blank">${ui('visit')} ↗</a>
<button type="button" class="btn" data-share data-url="${pageUrl(a)}" data-title="${e(a.name)}"><span class="lbl">${ui('share')}</span><span class="ok">${ui('copied')}</span></button></p>
<dl>
<dt>${ui('madeBy')}</dt><dd>${maker(a) || `<span class="mut">${ui('makerUnknown')}</span>`}</dd>
<dt>${ui('builtWith')}</dt><dd>${toolText(a)} <span class="mut">· ${b.verified ? ui('confirmed') : ui('unconfirmed')}</span></dd>
${a.region ? `<dt>${ui('region')}</dt><dd>${e(a.region)}</dd>` : ''}
<dt>${ui('dataSources')}</dt><dd>${srcs.length ? srcs.join(', ') : `<span class="mut">${ui('none2')}</span>`}</dd>
${a.languages?.length ? `<dt>${ui('languages')}</dt><dd>${a.languages.map(l => e(l.toUpperCase())).join(' · ')}</dd>` : ''}
<dt>${ui('added')}</dt><dd>${day(a.added)}</dd>
</dl>
<p class="meta">${(a.tags || []).map(t => `<a class="pill ghost" href="/?tag=${e(t)}">#${e(t)}</a>`).join('')}</p>
</div></div></main>`;
  const ld = {
    '@context': 'https://schema.org', '@type': 'WebApplication', name: a.name, url: a.url, description: a.description.en,
    applicationCategory: GENRE[a.category], operatingSystem: 'Any (web browser)', inLanguage: a.languages || undefined,
    image: imgUrl(a), keywords: (a.tags || []).join(', '), datePublished: a.added, isAccessibleForFree: true,
    author: a.author?.name ? { '@type': 'Organization', name: a.author.name, url: a.author.url || undefined } : undefined,
    mainEntityOfPage: pageUrl(a),
  };
  return shell({ title: `${a.name} · AI Made Apps`, desc: `${a.tagline.en} ${a.description.en}`.slice(0, 300), canonical: pageUrl(a), image: imgUrl(a), body, ld });
}

// ---------- write ----------
rmSync('dist', { recursive: true, force: true });
mkdirSync('dist/screenshots', { recursive: true });
if (existsSync('screenshots')) cpSync('screenshots', 'dist/screenshots', { recursive: true });
cpSync('site', 'dist', { recursive: true });
if (existsSync('assets/og.jpg')) cpSync('assets/og.jpg', 'dist/og.jpg');
writeFileSync('dist/index.html', shell({ title: 'AI Made Apps: a showcase of what you can build in days', desc: HOME_DESC, canonical: ORIGIN + '/', image: `${ORIGIN}/og.jpg`, body: homeBody, ld: homeLd, script: '<script src="/home.js"></script>' }));
for (const a of apps) { mkdirSync(`dist/apps/${a.slug}`, { recursive: true }); writeFileSync(`dist/apps/${a.slug}/index.html`, detail(a)); }
writeFileSync('dist/apps.json', JSON.stringify(apps.map(({ f, ...a }) => ({ ...a, page: pageUrl(a) })), null, 2));
const updated = apps[0].added;
writeFileSync('dist/feed.xml', `<?xml version="1.0" encoding="UTF-8"?><feed xmlns="http://www.w3.org/2005/Atom"><title>AI Made Apps</title><subtitle>Newly added apps</subtitle><link href="${ORIGIN}/feed.xml" rel="self"/><link href="${ORIGIN}/"/><id>${ORIGIN}/</id><updated>${new Date(updated).toISOString()}</updated>
${apps.map(a => `<entry><title>${e(a.name)}</title><link href="${pageUrl(a)}"/><id>${pageUrl(a)}</id><updated>${new Date(a.added).toISOString()}</updated><summary>${e(a.tagline.en)}</summary></entry>`).join('\n')}</feed>`);
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${ORIGIN}/</loc><lastmod>${day(updated)}</lastmod></url>${apps.map(a => `<url><loc>${pageUrl(a)}</loc><lastmod>${day(a.added)}</lastmod></url>`).join('')}</urlset>`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${ORIGIN}/sitemap.xml\n`);
console.log(`built ${apps.length} apps -> dist/ (${apps.length + 1} pages)`);
