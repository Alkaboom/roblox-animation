// List a channel's Shorts (id + title + views) from its /shorts page.  node tools/yt_list.mjs @Gneef [popular]
const handle = process.argv[2] || '@Gneef';
const t = await (await fetch(`https://www.youtube.com/${handle}/shorts`, { headers: { 'Accept-Language': 'en', Cookie: 'SOCS=CAI' } })).text();
const out = [];
for (const m of t.matchAll(/"reelWatchEndpoint":\{"videoId":"([\w-]{11})"/g)) out.push(m[1]);
const ids = [...new Set(out)];
const meta = {};
for (const m of t.matchAll(/"accessibilityText":"([^"]{3,200})"[^}]*?\}[\s\S]{0,4000}?"videoId":"([\w-]{11})"/g)) meta[m[2]] ??= m[1];
console.log(t.length, ids.length);
for (const id of ids) console.log(id, '|', meta[id] || '');
