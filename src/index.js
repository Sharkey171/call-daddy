import { DurableObject } from 'cloudflare:workers';
import { newKeys, send } from './push.js';
const KEY = /^[0-9a-f]{32}$/, ROLE = /^(dad|kid)$/, RING_MS = 60000, REPEAT_MS = 6000, PIECE = 1 << 20, MAX_VIDEO = 40 << 20, KEEP = 20;
const HOSTS = /(^|\.)(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)$/;
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

export default {
  async fetch(req, env) {
    const u = new URL(req.url), q = u.searchParams;
    if (u.pathname.startsWith('/api/')) {
      const k = q.get('k') || '', r = q.get('r') || '';
      if (!KEY.test(k) || !ROLE.test(r)) return json({ error: 'bad link' }, 400);
      const from = req.headers.get('origin');
      if (from && from !== u.origin) return json({ error: 'wrong site' }, 403);
      return env.LINE.get(env.LINE.idFromName(k)).fetch(req);
    }
    const r = ['dad', 'kid'].find(x => KEY.test(q.get(x) || '')), me = r ? `/?${r}=${q.get(r)}` : '/';
    if (u.pathname === '/manifest.webmanifest') return new Response(JSON.stringify({
      name: 'Call Daddy', short_name: 'Call Daddy', id: '/', start_url: me, scope: '/',
      // Installed as an app by Samsung Browser, the phone never shows alerts. A plain shortcut keeps them working.
      display: r === 'dad' ? 'browser' : 'standalone', background_color: '#ffd23f', theme_color: '#ffd23f',
      icons: [{ src: '/icon.png', sizes: '512x512', type: 'image/png' }],
    }), { headers: { 'content-type': 'application/manifest+json' } });
    if (u.pathname === '/') {
      const page = await (await env.ASSETS.fetch(new URL('/index.html', u))).text();
      // The phone has its own dark design. Saying so up front stops browsers with a forced dark mode repainting it.
      const own = r === 'dad' ? page.replace('<meta name="theme-color" content="#ffd23f">', '<meta name="theme-color" content="#15102b"><meta name="color-scheme" content="dark">').replace('<body>', '<body class="isdad">') : page;
      return new Response(own.replace('/manifest.webmanifest', '/manifest.webmanifest' + me.slice(1)), { headers: { 'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
    }
    return env.ASSETS.fetch(req);
  },
};

// One Line per family: holds who is connected, the current call and the alert subscriptions.
export class Line extends DurableObject {
  socks = new Map(); call = null;
  async keys() { let k = await this.ctx.storage.get('keys'); if (!k) { k = await newKeys(); await this.ctx.storage.put('keys', k); } return k; }
  tell(ws, m) { try { ws?.send(JSON.stringify(m)); } catch {} }
  all(m, role) { for (const [ws, r] of this.socks) if (!role || r === role) this.tell(ws, m); }
  async fetch(req) {
    const u = new URL(req.url), r = u.searchParams.get('r');
    await this.ctx.storage.put('origin', u.origin);
    if (u.pathname === '/api/ws') {
      if (req.headers.get('upgrade') !== 'websocket') return json({ error: 'websocket only' }, 426);
      const [client, ws] = Object.values(new WebSocketPair());
      ws.accept(); try { ws.binaryType = 'arraybuffer'; } catch {} this.socks.set(ws, r);
      ws.addEventListener('message', e => {
        if (typeof e.data !== 'string') { const c = this.call; if (c?.b && (ws === c.a || ws === c.b) && e.data.byteLength < 200000) try { (ws === c.a ? c.b : c.a).send(e.data); } catch {} return; }
        let m; try { m = JSON.parse(e.data); } catch { return; } this.message(ws, r, m); });
      const gone = () => { if (!this.socks.delete(ws)) return; const c = this.call; if (c && (c.a === ws || c.b === ws)) { if (c.b) { this.call = null; this.ctx.waitUntil(this.talked(c.id)); } else this.end(c.id); } };
      ws.addEventListener('close', gone); ws.addEventListener('error', gone);
      const c = this.call; if (c && !c.b && c.from !== r) this.tell(ws, { t: 'ring', id: c.id });
      this.ctx.waitUntil(this.catchUp(ws, r));
      return new Response(null, { status: 101, webSocket: client });
    }
    if (u.pathname === '/api/key') return json({ key: (await this.keys()).pub });
    if (u.pathname === '/api/sub' && req.method === 'POST') {
      const s = await req.json().catch(() => null); let host;
      try { const e = new URL(s.endpoint); if (e.protocol === 'https:' || this.env.TEST) host = e.hostname; } catch {}
      if (!host || !(HOSTS.test(host) || this.env.TEST) || !s.keys?.p256dh || !s.keys?.auth) return json({ error: 'This browser cannot receive call alerts' }, 400);
      const old = (await this.ctx.storage.get('subs-' + r)) || [];
      await this.ctx.storage.put('subs-' + r, [...old.filter(x => x.endpoint !== s.endpoint), { endpoint: s.endpoint, keys: s.keys }].slice(-3));
      return json({ ok: true });
    }
    if (u.pathname === '/api/test' && req.method === 'POST') {
      if (!(await this.ctx.storage.get('subs-' + r))?.length) return json({ error: 'Turn on ringing first' }, 409);
      await this.ctx.storage.put('test', r); await this.ctx.storage.setAlarm(Date.now() + 10000);
      return json({ ok: true });
    }
    if (u.pathname === '/api/calls') return json({ calls: await this.history(), seen: (await this.ctx.storage.get('callseen-' + r)) || 0 });
    if (u.pathname === '/api/callseen' && req.method === 'POST') { await this.ctx.storage.put('callseen-' + r, Date.now()); return json({ ok: true }); }
    // Lets the settings page show whether alerts really arrive on this device.
    if (u.pathname === '/api/got' && req.method === 'POST') { await this.ctx.storage.put('got-' + r, Date.now()); this.all({ t: 'got' }, r); return json({ ok: true }); }
    if (u.pathname === '/api/status' && req.method === 'POST') {
      const b = await req.json().catch(() => ({})), g = n => this.ctx.storage.get(n);
      return json({ known: !!b.endpoint && ((await g('subs-' + r)) || []).some(s => s.endpoint === b.endpoint), sent: (await g('sent-' + r)) || null, got: (await g('got-' + r)) || 0 });
    }
    if (u.pathname.startsWith('/api/msg') || u.pathname === '/api/wave') return this.post(req, u, r);
    return json({ error: 'not found' }, 404);
  }
  // Video messages and waves. Videos are kept in 1 MB pieces, the last KEEP in each direction.
  async list() { return (await this.ctx.storage.get('msgs')) || []; }
  async catchUp(ws, r) {
    this.tell(ws, { t: 'calls', n: await this.count(r) });
    this.tell(ws, { t: 'inbox', n: (await this.list()).filter(m => m.from !== r && !m.seen).length });
    const w = await this.ctx.storage.get('wave-' + r); if (w) { await this.ctx.storage.delete('wave-' + r); if (Date.now() - w < 864e5) this.tell(ws, { t: 'wave' }); }
  }
  async inbox(r) { const n = (await this.list()).filter(m => m.from !== r && !m.seen).length; this.all({ t: 'inbox', n }, r); }
  async wipe(m) { for (let i = 0; i < m.parts; i++) await this.ctx.storage.delete(`v-${m.id}-${i}`); }
  async post(req, u, r) {
    const to = r === 'dad' ? 'kid' : 'dad', who = r === 'dad' ? 'Daddy' : 'The iPad', id = u.searchParams.get('id') || '', st = this.ctx.storage;
    if (u.pathname === '/api/wave' && req.method === 'POST') {
      const live = [...this.socks.values()].includes(to); this.all({ t: 'wave' }, to); if (!live) await st.put('wave-' + to, Date.now());
      // A busy little hand can't flood the other phone with alerts.
      if (Date.now() - (this['waved-' + r] || 0) > 10000) { this['waved-' + r] = Date.now(); this.ctx.waitUntil(this.alert(to, { title: `${who} is waving at you! 👋`, body: 'Tap to wave back', tag: 'wave', ttl: 3600 })); }
      return json({ ok: true });
    }
    if (u.pathname === '/api/msgs') return json({ msgs: await this.list() });
    if (!KEY.test(id)) return json({ error: 'bad message' }, 400);
    if (u.pathname === '/api/msg' && req.method === 'POST') {
      const type = (req.headers.get('content-type') || '').split(';')[0], thumb = req.headers.get('x-thumb') || '';
      if (!/^video\/(mp4|webm)$/.test(type)) return json({ error: 'not a video' }, 415);
      if (!req.body || +req.headers.get('content-length') > MAX_VIDEO) return json({ error: 'The video is too long' }, 413);
      if ((await this.list()).some(m => m.id === id)) return json({ ok: true });
      const m = { id, from: r, type, size: 0, parts: 0, at: Date.now(), seen: false, thumb: /^data:image\/jpeg;base64,[A-Za-z0-9+/=]{1,20000}$/.test(thumb) ? thumb : '' };
      try {
        let buf = new Uint8Array(PIECE), n = 0; const flush = async () => { if (n) { await st.put(`v-${id}-${m.parts}`, buf.slice(0, n)); m.parts++; n = 0; } };
        for await (const c of req.body) { m.size += c.length; if (m.size > MAX_VIDEO) throw Error('The video is too long'); for (let i = 0; i < c.length;) { const k = Math.min(PIECE - n, c.length - i); buf.set(c.subarray(i, i + k), n); n += k; i += k; if (n === PIECE) await flush(); } }
        await flush(); if (!m.size) throw Error('The video was empty');
      } catch (e) { await this.wipe({ id, parts: m.parts + 1 }); return json({ error: e.message }, 400); }
      const all = [...await this.list(), m], mine = all.filter(x => x.from === r), old = mine.slice(0, Math.max(0, mine.length - KEEP));
      await st.put('msgs', all.filter(x => !old.includes(x))); for (const x of old) await this.wipe(x);
      await this.inbox(to); this.ctx.waitUntil(this.alert(to, { title: `New video from ${r === 'dad' ? 'Daddy' : 'the iPad'}! 🎬`, body: 'Tap to watch', tag: 'video', ttl: 86400 }));
      return json({ ok: true });
    }
    const l = await this.list(), m = l.find(x => x.id === id); if (!m) return json({ error: 'That video is gone' }, 404);
    if (u.pathname === '/api/msg') {
      const g = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''); let a = 0, z = m.size - 1;
      if (g && (g[1] || g[2])) { if (g[1]) { a = +g[1]; if (g[2]) z = Math.min(z, +g[2]); } else a = Math.max(0, m.size - +g[2]); if (a > z) return new Response(null, { status: 416, headers: { 'content-range': `bytes */${m.size}` } }); }
      let i = Math.floor(a / PIECE); const last = Math.floor(z / PIECE);
      const body = new ReadableStream({ pull: async c => { if (i > last) return c.close(); const p = new Uint8Array(await st.get(`v-${id}-${i}`)); c.enqueue(p.slice(Math.max(0, a - i * PIECE), Math.min(PIECE, z + 1 - i * PIECE))); i++; } }).pipeThrough(new FixedLengthStream(z - a + 1));
      return new Response(body, { status: g ? 206 : 200, headers: { 'content-type': m.type, 'accept-ranges': 'bytes', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', ...(g ? { 'content-range': `bytes ${a}-${z}/${m.size}` } : {}) } });
    }
    if (req.method !== 'POST') return json({ error: 'not found' }, 404);
    if (u.pathname === '/api/msgseen') { if (m.from !== r && !m.seen) { m.seen = true; await st.put('msgs', l); await this.inbox(r); } return json({ ok: true }); }
    if (u.pathname === '/api/msgdel') { await st.put('msgs', l.filter(x => x !== m)); await this.wipe(m); await this.inbox(r); await this.inbox(to); return json({ ok: true }); }
    return json({ error: 'not found' }, 404);
  }
  async alarm() { const r = await this.ctx.storage.get('test'); if (r) { await this.ctx.storage.delete('test'); await this.alert(r, { title: 'Test ring', body: 'This is how a call will sound.' }); } }
  async alert(r, data) {
    const name = 'subs-' + r, subs = (await this.ctx.storage.get(name)) || [], keys = await this.keys(), subject = await this.ctx.storage.get('origin');
    const dead = []; let good = 0;
    await Promise.all(subs.map(async s => { try { const x = await send(s, keys, subject, data); if (x.status === 404 || x.status === 410) dead.push(s.endpoint); else if (x.ok) good++; else console.log('alert failed', x.status, await x.text()); } catch (e) { console.log('alert failed', e.message); } }));
    if (subs.length) await this.ctx.storage.put('sent-' + r, { at: Date.now(), ok: good > 0 });
    if (dead.length) await this.ctx.storage.put(name, ((await this.ctx.storage.get(name)) || []).filter(s => !dead.includes(s.endpoint)));
  }
  // Call history: the last 50, with how each one ended.
  async history() { return (await this.ctx.storage.get('calls')) || []; }
  async count(r) { const seen = (await this.ctx.storage.get('callseen-' + r)) || 0; return (await this.history()).filter(c => c.from !== r && c.state === 'missed' && c.at > seen).length; }
  async tellCalls() { for (const r of ['dad', 'kid']) this.all({ t: 'calls', n: await this.count(r) }, r); }
  async log(c, state) {
    await this.ctx.storage.put('calls', [...await this.history(), { id: c.id, from: c.from, at: c.at, state }].slice(-50)); await this.tellCalls();
    if (state === 'missed') await this.alert(c.from === 'dad' ? 'kid' : 'dad', { title: c.from === 'dad' ? 'You missed a call from Daddy' : 'Missed call from the iPad', body: 'Tap to call back', tag: 'call', ttl: 86400 });
  }
  async talked(id) { const l = await this.history(), c = l.find(x => x.id === id && x.state === 'answered'); if (c) { c.end = Date.now(); await this.ctx.storage.put('calls', l); await this.tellCalls(); } }
  end(id, why) { const c = this.call; if (c?.id === id) { clearInterval(c.timer); this.call = null; this.ctx.waitUntil(c.b ? this.talked(id) : this.log(c, why === 'busy' ? 'declined' : 'missed')); } this.all({ t: 'end', id, why }); }
  message(ws, r, m) {
    const c = this.call;
    if (m.t === 'ping') return this.tell(ws, { t: 'pong' });
    if (m.t === 'call' && typeof m.id === 'string' && KEY.test(m.id)) {
      // Both called at once: the second caller is told to pick up the first call.
      if (c && !c.b && c.from !== r) return this.tell(ws, { t: 'ring', id: c.id, cross: true });
      if (c) this.end(c.id);
      const to = r === 'dad' ? 'kid' : 'dad', n = this.call = { id: m.id, from: r, a: ws, b: null, at: Date.now() };
      const go = () => this.ctx.waitUntil(this.alert(to, r === 'dad' ? { title: 'Daddy is calling!', body: 'Tap to answer' } : { title: 'The iPad is calling!', body: 'Tap to answer' }));
      this.all({ t: 'ring', id: n.id }, to); go();
      n.timer = setInterval(() => Date.now() - n.at > RING_MS ? this.end(n.id, 'timeout') : go(), REPEAT_MS);
    } else if (!c || m.id !== c.id) { if (m.t === 'take') this.tell(ws, { t: 'end', id: m.id }); else if (m.t === 'end' && KEY.test(m.id || '')) { this.all({ t: 'end', id: m.id }); this.ctx.waitUntil(this.talked(m.id)); } }
    else if (m.t === 'take' && c.from !== r) {
      if (c.b) return this.tell(ws, { t: 'end', id: m.id });
      c.b = ws; clearInterval(c.timer); this.ctx.waitUntil(this.log({ ...c, at: Date.now() }, 'answered')); this.all({ t: 'taken', id: c.id });
    } else if (m.t === 'end') this.end(c.id, m.why === 'busy' ? 'busy' : undefined);
    else if (m.t === 'sig' && c.b && (ws === c.a || ws === c.b)) this.tell(ws === c.a ? c.b : c.a, { t: 'sig', id: c.id, d: m.d });
  }
}
