import LETTER from './letter.js';
const G_ASN = new Set([15169, 396982, 19527, 36040, 43515, 36384, 36385, 41264, 139070, 139190]);
const WPM = 238;
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const inl = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

// ---- render letter -> html + section map (used for dwell/read-time math)
const SECS = [];
const BODY = (() => {
  let h = '', ol = false, cur = null;
  const closeOl = () => { if (ol) { h += '</ol>'; ol = false; } };
  const open = t => { closeOl(); if (cur) h += '</section>'; cur = { id: 's' + SECS.length, title: t, words: 0 }; SECS.push(cur); h += `<section id="${cur.id}">`; };
  for (const raw of LETTER.split('\n')) {
    const l = raw.trim(); if (!l) continue;
    let m;
    if ((m = l.match(/^# (.*)/))) { open('Opening'); h += `<h1>${inl(m[1])}</h1>`; }
    else if ((m = l.match(/^## (.*)/))) { open(m[1]); h += `<h2>${inl(m[1])}</h2>`; }
    else if ((m = l.match(/^\d+\. (.*)/))) { if (!ol) { h += '<ol>'; ol = true; } h += `<li>${inl(m[1])}</li>`; cur.words += m[1].split(/\s+/).length; }
    else { closeOl(); h += `<p${l.startsWith('☐') ? ' class="ck"' : ''}>${inl(l.replace(/^☐\s*/, ''))}</p>`; cur.words += l.split(/\s+/).length; }
  }
  closeOl(); return h + '</section>';
})();
const TOTAL_WORDS = SECS.reduce((a, s) => a + s.words, 0);

const CSS = `:root{--p:#6750a4;--op:#fff;--s:#fef7ff;--sc:#f3edf7;--on:#1d1b20;--onv:#49454f;--ol:#cac4d0;--pc:#eaddff}
@media(prefers-color-scheme:dark){:root{--p:#d0bcff;--op:#381e72;--s:#141218;--sc:#211f26;--on:#e6e0e9;--onv:#cac4d0;--ol:#49454f;--pc:#4f378b}}
*{box-sizing:border-box}html{background:var(--s);color:var(--on)}
body{margin:0;font:400 16px/24px Roboto,"Google Sans",system-ui,-apple-system,"Segoe UI",sans-serif;letter-spacing:.5px}
.bar{position:sticky;top:0;z-index:2;height:64px;display:flex;align-items:center;gap:16px;padding:0 16px;background:var(--sc);box-shadow:0 1px 3px rgba(0,0,0,.3);font:400 22px/28px Roboto,"Google Sans",system-ui,sans-serif;letter-spacing:0}
.bar i{width:40px;height:40px;border-radius:50%;background:var(--p);color:var(--op);display:grid;place-items:center;font:500 20px/1 Roboto,system-ui,sans-serif}
main{max-width:720px;margin:0 auto;padding:24px 16px 72px;display:grid;gap:16px}
section{background:var(--sc);border-radius:28px;padding:24px clamp(20px,5vw,32px)}
h1{font:400 clamp(32px,8vw,45px)/1.15 Roboto,"Google Sans",system-ui,sans-serif;letter-spacing:0;margin:0 0 24px}
h2{font:400 24px/32px Roboto,"Google Sans",system-ui,sans-serif;letter-spacing:0;color:var(--p);margin:0 0 16px}
p{margin:0 0 16px}section>:last-child{margin-bottom:0}b{font-weight:500;color:var(--p)}
.ck{display:flex;align-items:center;gap:16px;padding:12px 16px;border-radius:12px;background:var(--pc);font:500 22px/28px Roboto,system-ui,sans-serif;letter-spacing:0}
.ck:before{content:"";flex:none;width:18px;height:18px;border:2px solid var(--onv);border-radius:2px}
ol{margin:0;padding-left:24px}li{margin:0 0 12px;padding-left:4px}li::marker{color:var(--p);font-weight:500}
@media(prefers-reduced-motion:no-preference){html{scroll-behavior:smooth}}`;

const TRACK = `(()=>{const q=location.search,sid=crypto.randomUUID(),t0=Date.now();let act=0,hid=0,blur=0,cp=0,mx=0,li=Date.now();const vis=new Set(),sec={},I=()=>li=Date.now();
['mousemove','keydown','scroll','touchstart','click','wheel'].forEach(e=>addEventListener(e,I,{passive:true}));
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting?vis.add(e.target.id):vis.delete(e.target.id)),{threshold:.35});
document.querySelectorAll('section').forEach(s=>io.observe(s));
const sc=()=>{const d=document.documentElement;mx=Math.max(mx,Math.min(1,(scrollY+innerHeight)/d.scrollHeight))};addEventListener('scroll',sc,{passive:true});sc();
setInterval(()=>{if(!document.hidden&&document.hasFocus()&&Date.now()-li<45000){act++;vis.forEach(i=>sec[i]=(sec[i]||0)+1)}},1000);
function send(f){navigator.sendBeacon('/t'+q,JSON.stringify({sid,f,wall:Math.round((Date.now()-t0)/1000),act,hid,blur,cp,mx:+mx.toFixed(3),sec,tz:Intl.DateTimeFormat().resolvedOptions().timeZone,lang:navigator.language,scr:screen.width+'x'+screen.height,vp:innerWidth+'x'+innerHeight}))}
document.addEventListener('visibilitychange',()=>{if(document.hidden){hid++;send(1)}});
addEventListener('blur',()=>blur++);document.addEventListener('copy',()=>cp++);
setInterval(()=>send(0),10000);addEventListener('pagehide',()=>send(1));setTimeout(()=>send(0),1500)})();`;

// ---- helpers
const who = req => { const c = req.cf || {}; return { ip: req.headers.get('cf-connecting-ip') || '?', asn: c.asn, org: c.asOrganization, city: c.city, region: c.region, country: c.country, colo: c.colo, ua: req.headers.get('user-agent') || '', ref: req.headers.get('referer') || '', alang: req.headers.get('accept-language') || '', http: c.httpProtocol, tls: c.tlsVersion }; };
const isGoogle = (req, env, url) => { const c = req.cf || {}; return G_ASN.has(+c.asn) || /google/i.test(c.asOrganization || '') || (!!env.REPORT_KEY && url.searchParams.get('k') === env.REPORT_KEY); };
async function same(a, b) { const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s || ''))); const x = await h(a), y = await h(b); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return d === 0; }
const notify = (env, text) => env.SLACK_WEBHOOK ? fetch(env.SLACK_WEBHOOK, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: '```' + text.slice(0, 3500) + '```' }) }).catch(() => {}) : null;
const mmss = s => `${Math.floor(s / 60)}m${String(Math.round(s % 60)).padStart(2, '0')}s`;

function verdict(s) {
  const exp = TOTAL_WORDS / WPM * 60, a = s.act || 0, sec = s.sec || {};
  const read = SECS.filter(x => (sec[x.id] || 0) >= x.words / WPM * 60 * 0.4);
  const missed = SECS.filter(x => !read.includes(x)).map(x => x.title);
  let v;
  if (a >= exp * 0.7 && s.mx >= 0.95 && read.length === SECS.length) v = 'READ IN FULL: enough attentive time on every section';
  else if (a >= exp * 0.35 && s.mx >= 0.8) v = 'SKIMMED: reached the end but not enough time to read every word';
  else v = 'NOT READ: insufficient attentive time. Treat as ignored / not important to them';
  return { exp: Math.round(exp), active: a, sectionsRead: read.length, sectionsTotal: SECS.length, missed, v };
}
const summary = (r, final) => { const w = verdict(r); return `${final ? 'GOOGLE VISIT SUMMARY' : 'Google visit (live)'}\nIP ${r.ip} | AS${r.asn} ${r.org || ''}\n${[r.city, r.region, r.country].filter(Boolean).join(', ')} | colo ${r.colo}\nOn page ${mmss(r.wall)} | attentive ${mmss(w.active)} of ~${mmss(w.exp)} needed to read it all\nMax scroll ${Math.round(r.mx * 100)}% | sections read ${w.sectionsRead}/${w.sectionsTotal}\nMinimized/tab-hidden ${r.hid}x | window blur ${r.blur}x | copies ${r.cp}\nVERDICT: ${w.v}${w.missed.length && w.sectionsRead ? '\nNot read: ' + w.missed.join('; ') : ''}\nUA ${r.ua}`; };

export default {
  async fetch(req, env, ctx) {
    const url = new URL(req.url);
    if (url.pathname === '/report') {
      const k = url.searchParams.get('key') || (req.headers.get('authorization') || '').replace(/^Bearer /, '');
      if (!env.REPORT_KEY || !(await same(k, env.REPORT_KEY))) return new Response('not found', { status: 404 });
      const list = await env.KV.list({ prefix: 'v:' }), out = [];
      for (const { name } of list.keys) { const r = await env.KV.get(name, 'json'); if (r) out.push({ ...r, assessment: verdict(r) }); }
      out.sort((a, b) => b.updated - a.updated);
      return new Response(JSON.stringify(out, null, 2), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    }
    if (url.pathname === '/t' && req.method === 'POST') {
      if (!isGoogle(req, env, url)) return new Response(null, { status: 204 });
      let d; try { d = JSON.parse((await req.text()).slice(0, 8192)); } catch { return new Response(null, { status: 400 }); }
      if (!/^[a-f0-9-]{36}$/.test(d.sid || '')) return new Response(null, { status: 400 });
      const num = (x, m) => Math.max(0, Math.min(m, +x || 0));
      const key = 'v:' + d.sid, prev = (await env.KV.get(key, 'json')) || { first: Date.now() };
      const sec = {}; for (const s of SECS) sec[s.id] = num(d.sec && d.sec[s.id], 86400);
      const rec = { ...prev, ...who(req), sid: d.sid, first: prev.first, updated: Date.now(), wall: num(d.wall, 864000), act: num(d.act, 864000), hid: num(d.hid, 9999), blur: num(d.blur, 9999), cp: num(d.cp, 9999), mx: Math.min(1, num(d.mx, 1)), sec, tz: String(d.tz || '').slice(0, 64), lang: String(d.lang || '').slice(0, 16), scr: String(d.scr || '').slice(0, 16), vp: String(d.vp || '').slice(0, 16) };
      const doNotify = d.f && Date.now() - (prev.notified || 0) > 120000;
      if (doNotify) rec.notified = Date.now();
      await env.KV.put(key, JSON.stringify(rec), { expirationTtl: 7776000 });
      if (doNotify) ctx.waitUntil(notify(env, summary(rec, true)));
      return new Response(null, { status: 204 });
    }
    if (url.pathname === '/manifest.webmanifest') return new Response(JSON.stringify({ name: 'Dear Google', short_name: 'Dear Google', description: 'An open letter', lang: 'en-US', start_url: '/', scope: '/', display: 'standalone', theme_color: '#6750a4', background_color: '#fef7ff', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }] }), { headers: { 'content-type': 'application/manifest+json', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/icon.svg') return new Response('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="112" fill="#6750a4"/><text x="256" y="354" font-family="Roboto,Arial,sans-serif" font-size="300" font-weight="500" text-anchor="middle" fill="#fff">G</text></svg>', { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400' } });
    if (url.pathname === '/narration.mp3') {
      if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, {status:405, headers:{Allow:'GET, HEAD'}});
      const audio = await env.KV.get('narration:mp3', 'arrayBuffer');
      if (!audio) return new Response('Narration not available yet', {status:503, headers:{'cache-control':'no-store'}});
      const n = audio.byteLength;
      const headers = {'content-type':'audio/mpeg','accept-ranges':'bytes','cache-control':'public, max-age=300'};
      const range = req.headers.get('range');
      if (range) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(range);
        const start = m && m[1] ? Number(m[1]) : m && m[2] ? Math.max(0,n-Number(m[2])) : n;
        const end = m && m[1] && m[2] ? Math.min(n-1,Number(m[2])) : n-1;
        if (!m || start >= n || start > end || !Number.isSafeInteger(start) || !Number.isSafeInteger(end)) return new Response(null,{status:416,headers:{...headers,'content-range':'bytes */'+n}});
        return new Response(req.method === 'HEAD' ? null : audio.slice(start,end+1),{status:206,headers:{...headers,'content-range':'bytes '+start+'-'+end+'/'+n,'content-length':String(end-start+1)}});
      }
      return new Response(req.method === 'HEAD' ? null : audio,{headers:{...headers,'content-length':String(n)}});
    }
    if (url.pathname !== '/') return new Response('not found', { status: 404 });
    const g = isGoogle(req, env, url), w = who(req);
    if (g) {
      const seen = 'seen:' + w.ip;
      if (!(await env.KV.get(seen))) {
        await env.KV.put(seen, '1', { expirationTtl: 300 });
        ctx.waitUntil(notify(env, `GOOGLE IP OPENED THE LETTER\nIP ${w.ip} | AS${w.asn} ${w.org || ''}\n${[w.city, w.region, w.country].filter(Boolean).join(', ')} | colo ${w.colo}\nUA ${w.ua}\nReferrer ${w.ref || 'none'} | Lang ${w.alang} | ${w.http} ${w.tls}\n${new Date().toISOString()}`));
      }
    }
    const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><meta name="theme-color" content="#6750a4"><link rel="manifest" href="/manifest.webmanifest"><link rel="icon" href="/icon.svg" type="image/svg+xml"><title>Dear Google</title><style>${CSS}</style></head><body><header class="bar"><i>G</i><span>An open letter</span></header><main><div style="padding:16px 24px;background:var(--sc);border-radius:28px"><label for="narration">Listen to the letter</label><audio id="narration" controls preload="none" style="display:block;width:100%;margin-top:8px" src="/narration.mp3"></audio></div>${BODY}</main>${g ? `<script>${TRACK}</script>` : ''}</body></html>`;
    return new Response(html, { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'referrer-policy': 'no-referrer' } });
  }
};
