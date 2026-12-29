// Camera effects for Call Daddy. Everything runs on the device; the face finder is loaded the first time a hat is picked.
window.FX = (() => {
  const TAU = Math.PI * 2, R = n => Math.random() * n;
  const oval = (g, x, y, a, b, fill, rot = 0) => { g.beginPath(); g.ellipse(x, y, a, b, rot, 0, TAU); g.fillStyle = fill; g.fill(); };
  const poly = (g, p, fill, line) => { g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = fill; g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); } };
  const heart = (g, x, y, s, fill) => { g.beginPath(); g.moveTo(x, y + s * .9); g.bezierCurveTo(x - s * 1.5, y - s * .1, x - s * .7, y - s * 1.1, x, y - s * .35); g.bezierCurveTo(x + s * .7, y - s * 1.1, x + s * 1.5, y - s * .1, x, y + s * .9); g.fillStyle = fill; g.fill(); };
  const star = (g, x, y, s, fill, rot = 0) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = rot - Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? s * .45 : s; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = fill; g.fill(); };
  const whiskers = (g, n) => { g.strokeStyle = '#fff'; g.lineWidth = 5; g.lineCap = 'round'; for (const s of [-1, 1]) for (const k of [-1, 0, 1]) { g.beginPath(); g.moveTo(n.x + s * 32, n.y + 14 + k * 9); g.lineTo(n.x + s * 125, n.y + 10 + k * 26); g.stroke(); } };
  const RAIN = ['#ff4d5e', '#ff9d2e', '#ffe14a', '#4fd36b', '#43b4ff', '#a56bff'];

  // Hats are drawn with the eyes at (-50,0) and (50,0); n is the nose.
  const HATS = {
    bunny(g, n, t) { for (const s of [-1, 1]) { const w = Math.sin(t * 3 + s) * .06; oval(g, s * 52, -225, 34, 108, '#fff', s * .16 + w); oval(g, s * 52, -218, 17, 78, '#ffb3cf', s * .16 + w); } whiskers(g, n); oval(g, n.x, n.y, 21, 15, '#ff7fae'); g.fillStyle = '#fff'; g.fillRect(n.x - 17, n.y + 42, 16, 26); g.fillRect(n.x + 1, n.y + 42, 16, 26); },
    cat(g, n) { for (const s of [-1, 1]) { poly(g, [[s * 22, -140], [s * 118, -108], [s * 104, -240]], '#ff9d2e', '#c96a00'); poly(g, [[s * 50, -140], [s * 100, -124], [s * 94, -198]], '#ffc9d8'); } whiskers(g, n); poly(g, [[n.x - 19, n.y - 11], [n.x + 19, n.y - 11], [n.x, n.y + 13]], '#ff6f9c'); },
    crown(g, n, t) { poly(g, [[-105, -118], [-122, -225], [-62, -172], [0, -250], [62, -172], [122, -225], [105, -118]], '#ffcf24', '#d99a00'); [['#ff4d5e', -60], ['#43b4ff', 0], ['#4fd36b', 60]].forEach(([c, x]) => oval(g, x, -142, 13, 13, c)); [[-122, -225], [0, -250], [122, -225]].forEach(([x, y], i) => star(g, x, y, 17 + Math.sin(t * 5 + i * 2) * 5, '#fff', t)); },
    shades(g) { g.strokeStyle = '#ff3d8b'; g.lineWidth = 12; g.beginPath(); g.moveTo(-14, -6); g.lineTo(14, -6); g.moveTo(-95, -8); g.lineTo(-130, -14); g.moveTo(95, -8); g.lineTo(130, -14); g.stroke(); for (const s of [-1, 1]) { star(g, s * 52, 4, 62, '#ff3d8b'); star(g, s * 52, 4, 44, '#24143f'); oval(g, s * 52 - 10, -10, 9, 5, '#ffffffaa', -.6); } },
    clown(g, n) { for (const s of [-1, 1]) [[95, -120], [130, -75], [142, -25], [126, 25], [58, -160]].forEach(([x, y], i) => { oval(g, s * x, y, 42, 42, RAIN[i]); }); oval(g, n.x, n.y, 34, 34, '#f22b3a'); oval(g, n.x - 11, n.y - 12, 9, 7, '#ffffffcc'); for (const s of [-1, 1]) oval(g, s * 82, 72, 24, 20, '#ff6f8f99'); },
    unicorn(g, n, t) { RAIN.forEach((c, i) => oval(g, -72 + i * 29, -138 + Math.abs(i - 2.5) * 9, 27, 31, c)); poly(g, [[-25, -150], [25, -150], [0, -305]], '#ffe9a8', '#e8b93a'); g.strokeStyle = '#e8b93a'; g.lineWidth = 6; for (let i = 0; i < 4; i++) { const y = -168 - i * 30, w = 21 - i * 4.6; g.beginPath(); g.moveTo(-w, y); g.lineTo(w, y - 13); g.stroke(); } for (const s of [-1, 1]) poly(g, [[s * 70, -140], [s * 118, -122], [s * 112, -205]], '#fff', '#e3d5f5'); star(g, 52, -285, 14 + Math.sin(t * 6) * 6, '#fff', t); },
    party(g, n, t) { poly(g, [[-78, -118], [78, -118], [0, -300]], '#43b4ff', '#1b7fd0'); [[-34, -142, 0], [24, -150, 1], [-8, -190, 2], [16, -222, 3], [-2, -256, 0]].forEach(([x, y, c]) => oval(g, x, y, 11, 11, RAIN[c])); for (let i = 0; i < 9; i++) oval(g, Math.cos(i * .7 + t * 4) * 17, -304 + Math.sin(i * .7 + t * 4) * 17, 13, 13, RAIN[i % 6]); },
  };

  const wash = (g, w, h, mode, fill, a = 1) => { g.save(); g.globalCompositeOperation = mode; g.globalAlpha = a; g.fillStyle = fill; g.fillRect(0, 0, w, h); g.restore(); };
  const bits = (n, f) => Array.from({ length: n }, f);
  const seeds = bits(46, () => ({ x: R(1), y: R(1), s: .5 + R(1), p: R(TAU) }));
  // Picture effects redraw the whole frame; v is the camera, g already holds the plain frame.
  const LOOKS = {
    plain() {},
    mirror(g, w, h, t, v) { const n = 48; for (let i = 0; i < n; i++) { const a = i / n, warp = x => x + .055 * Math.sin(x * TAU * 1.5 + t * 1.6), p = Math.max(0, warp(a)), q = Math.min(1, warp((i + 1) / n)), z = 1 + .16 * Math.sin(a * TAU + t * 1.2); g.drawImage(v, p * v.videoWidth, v.videoHeight * (1 - 1 / Math.max(1, z)) / 2, Math.max(1, (q - p) * v.videoWidth), v.videoHeight / Math.max(1, z), a * w, 0, w / n + 1, h); } },
    twins(g, w, h, t, v) { g.drawImage(v, v.videoWidth * .25, 0, v.videoWidth * .5, v.videoHeight, 0, 0, w / 2, h); g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(v, v.videoWidth * .25, 0, v.videoWidth * .5, v.videoHeight, 0, 0, w / 2, h); g.restore(); },
    blocks(g, w, h, t, v, tmp) { const k = 44 / Math.max(w, h), a = Math.max(1, w * k | 0), b = Math.max(1, h * k | 0); tmp.width = a; tmp.height = b; tmp.getContext('2d').drawImage(v, 0, 0, a, b); g.save(); g.imageSmoothingEnabled = false; g.drawImage(tmp, 0, 0, w, h); g.restore(); },
    rainbow(g, w, h, t) { const l = g.createLinearGradient(0, 0, w, h); for (let i = 0; i <= 6; i++) l.addColorStop(i / 6, `hsl(${(i * 60 + t * 60) % 360} 95% 60%)`); wash(g, w, h, 'color', l, .75); },
    film(g, w, h, t) { wash(g, w, h, 'saturation', '#000'); wash(g, w, h, 'multiply', '#ffe2ad'); g.fillStyle = '#0006'; for (let i = 0; i < 3; i++) g.fillRect(R(w), 0, 1.5, h); wash(g, w, h, 'source-over', '#000', .04 + R(.08)); },
    sea(g, w, h, t) { wash(g, w, h, 'multiply', '#59c8f5'); for (const b of seeds) { const y = h * (1.1 - ((b.y + t * .12 * b.s) % 1.2)), x = b.x * w + Math.sin(t * 2 + b.p) * w * .02, r = w * .014 * b.s; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = '#ffffff44'; g.fill(); g.strokeStyle = '#ffffffcc'; g.lineWidth = Math.max(1, r * .18); g.stroke(); } [['#ff8a2a', .3, 1], ['#ffe14a', .62, -1], ['#ff5fa2', .82, 1]].forEach(([c, y, d], i) => { const p = ((t * .1 * (1 + i * .3) + i * .37) % 1.3) - .15, x = (d > 0 ? p : 1 - p) * w, s = w * .035, yy = y * h + Math.sin(t * 3 + i) * s * .5; poly(g, [[x - d * s * .8, yy], [x - d * s * 1.7, yy - s * .7], [x - d * s * 1.7, yy + s * .7]], c); oval(g, x, yy, s, s * .62, c); oval(g, x + d * s * .5, yy - s * .12, s * .16, s * .16, '#fff'); oval(g, x + d * s * .55, yy - s * .12, s * .08, s * .08, '#111'); }); },
    snow(g, w, h, t) { for (const b of seeds) oval(g, ((b.x + Math.sin(t + b.p) * .03 + 1) % 1) * w, ((b.y + t * .13 * b.s) % 1.05) * h, w * .009 * b.s + 1, w * .009 * b.s + 1, '#fffffff0'); },
    disco(g, w, h, t) { wash(g, w, h, 'overlay', `hsl(${Math.floor(t * 2) * 77 % 360} 95% 55%)`, .5); for (const b of seeds) { const a = t * .6 + b.p; oval(g, w * (.5 + Math.cos(a) * .6 * b.x * 1.3), h * (.5 + Math.sin(a) * .6 * b.y * 1.3), w * .016 * b.s, w * .016 * b.s, `hsla(${b.p * 57},100%,75%,.65)`); } },
  };

  let finder = null;
  const script = u => new Promise((ok, no) => { const s = document.createElement('script'); s.src = u; s.onload = ok; s.onerror = () => no(Error('load')); document.head.append(s); });
  const load = () => finder ||= (async () => { await script('/face/face-api.js'); const f = window.faceapi; try { await f.tf.setBackend('webgl'); } catch { await f.tf.setBackend('cpu'); } await f.tf.ready(); await f.nets.tinyFaceDetector.loadFromUri('/face'); await f.nets.faceLandmark68TinyNet.loadFromUri('/face'); return f; })().catch(e => { finder = null; throw e; });
  const mid = p => ({ x: p.reduce((a, b) => a + b.x, 0) / p.length, y: p.reduce((a, b) => a + b.y, 0) / p.length });

  function start(video, canvas, note, size = 640, over = null) {
    const g = canvas.getContext('2d'), tmp = document.createElement('canvas'), small = document.createElement('canvas'); let name = null, on = true, face = null, seen = 0, looking = false, locked = false, last = 0;
    async function look() {
      if (looking) return; looking = true;
      try {
        note('Finding your face…'); const f = await load(), opt = new f.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: .35 });
        while (on && HATS[name]) {
          if (video.videoWidth && !document.hidden) {
            const k = 320 / Math.max(video.videoWidth, video.videoHeight); small.width = video.videoWidth * k | 0; small.height = video.videoHeight * k | 0; small.getContext('2d').drawImage(video, 0, 0, small.width, small.height);
            const r = await f.detectSingleFace(small, opt).withFaceLandmarks(true);
            if (r) { const p = r.landmarks.positions, W = small.width, H = small.height, n = q => ({ x: q.x / W, y: q.y / H }), a = { l: n(mid(p.slice(36, 42))), r: n(mid(p.slice(42, 48))), n: n(p[30]) }; seen = performance.now(); if (!face) face = a; else for (const q of ['l', 'r', 'n']) { face[q].x += (a[q].x - face[q].x) * .6; face[q].y += (a[q].y - face[q].y) * .6; } note(''); }
            else if (performance.now() - seen > 900) { face = null; note('Look at the camera!'); }
          }
          await new Promise(q => setTimeout(q, 25));
        }
      } catch { note("Hats aren't working here. Try a picture effect."); }
      looking = false;
    }
    function draw(now) {
      if (!on) return; requestAnimationFrame(draw); if (now - last < 38 || !name || !video.videoWidth) return; last = now;
      // While recording the picture must keep one size, even if the device is turned.
      const k = Math.min(1, size / Math.max(video.videoWidth, video.videoHeight)), w = locked ? canvas.width : Math.round(video.videoWidth * k), h = locked ? canvas.height : Math.round(video.videoHeight * k), t = now / 1000;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      g.drawImage(video, 0, 0, w, h);
      if (LOOKS[name]) LOOKS[name](g, w, h, t, video, tmp);
      else if (face) { const lx = face.l.x * w, ly = face.l.y * h, rx = face.r.x * w, ry = face.r.y * h, d = Math.hypot(rx - lx, ry - ly), a = Math.atan2(ry - ly, rx - lx), cx = (lx + rx) / 2, cy = (ly + ry) / 2, s = d / 100, nx = face.n.x * w - cx, ny = face.n.y * h - cy; g.save(); g.translate(cx, cy); g.rotate(a); g.scale(s, s); HATS[name](g, { x: (nx * Math.cos(a) + ny * Math.sin(a)) / s, y: (-nx * Math.sin(a) + ny * Math.cos(a)) / s }, t); g.restore(); }
      if (over && !over.hidden) { const z = Math.max(over.width / w, over.height / h), a = over.width / z, b = over.height / z; g.drawImage(over, (w - a) / 2, (h - b) / 2, a, b); }
    }
    requestAnimationFrame(draw);
    return { lock(x) { locked = x; }, set(n) { name = n; note(''); if (HATS[n]) look(); }, stop() { on = false; note(''); } };
  }

  // Hearts, confetti and so on, shown over the whole screen on both devices.
  let parts = [], running = false;
  function boom(canvas, kind) {
    const g = canvas.getContext('2d'); canvas.hidden = false; const W = canvas.width = innerWidth, H = canvas.height = innerHeight, u = Math.min(W, H);
    if (parts.length < 240) parts.push(...bits(kind === 'confetti' ? 80 : 34, () => { const up = kind !== 'confetti'; return { kind, x: R(W), y: up ? H + R(H * .4) : -R(H * .6), v: (up ? -1 : 1) * H * (.28 + R(.3)), s: u * (.018 + R(.028)), p: R(TAU), c: kind === 'hearts' ? ['#ff3d6e', '#ff7fae', '#ff5fd0'][R(3) | 0] : RAIN[R(6) | 0] }; }));
    if (running) return; running = true; let last = performance.now();
    (function step(now) { const dt = Math.min(.05, Math.max(0, now - last) / 1000), t = now / 1000; last = now; g.clearRect(0, 0, canvas.width, canvas.height);
      parts = parts.filter(p => p.v < 0 ? p.y > -p.s * 3 : p.y < canvas.height + p.s * 3);
      for (const p of parts) { p.y += p.v * dt; const x = p.x + Math.sin(t * 2.4 + p.p) * p.s; if (p.kind === 'waves') { g.font = `${p.s * 2.6}px sans-serif`; g.textAlign = 'center'; g.save(); g.translate(x, p.y); g.rotate(Math.sin(t * 9 + p.p) * .35); g.fillText('👋', 0, 0); g.restore(); } else if (p.kind === 'hearts') heart(g, x, p.y, p.s, p.c); else if (p.kind === 'stars') star(g, x, p.y, p.s * 1.2, '#ffe14a', t + p.p); else if (p.kind === 'balloons') { g.strokeStyle = '#fff9'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, p.y + p.s * 1.6); g.lineTo(x, p.y + p.s * 4); g.stroke(); oval(g, x, p.y, p.s * 1.3, p.s * 1.6, p.c); oval(g, x - p.s * .4, p.y - p.s * .6, p.s * .2, p.s * .35, '#fff8', .5); } else { g.save(); g.translate(x, p.y); g.rotate(t * 3 + p.p); g.fillStyle = p.c; g.fillRect(-p.s * .5, -p.s * .25, p.s, p.s * .5); g.restore(); } }
      if (parts.length) requestAnimationFrame(step); else { running = false; canvas.hidden = true; } })(last);
  }
  return { start, boom, clear() { parts = []; } };
})();
