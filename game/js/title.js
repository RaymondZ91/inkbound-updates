// Inkbound animated title screen: the cave scene from the logo, drawn live.
// InkTitle.start(canvas) / InkTitle.stop(). Eyes follow the cursor, scarf flaps, motes drift and dodge the pointer.
window.InkTitle = (function () {
  const VW = 1600, VH = 900, INK = '#18181e', CREAM = '#f6efdc', RED = '#d9553f';
  const FT = '"Permanent Marker", "PM", cursive', FB = '"Patrick Hand", "PH", cursive';
  let seed = 11; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; const J = a => (rnd() * 2 - 1) * a;
  let cv, ctx, raf = 0, layers = null, motes = [], drips = [], mouse = { x: VW * .6, y: VH * .4, sx: VW * .6, sy: VH * .4 }, t0 = 0, blink = 0, onMove;
  function off() { const c = document.createElement('canvas'); c.width = VW; c.height = VH; return c; }
  function wob(c, pts) { c.beginPath(); pts.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); }
  function spires(c, base, col, kind, n, hmin, hmax) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) { const x = (i + .5) / n * (VW + 200) - 100 + J(VW / n * .3), h = hmin + rnd() * (hmax - hmin);
      if (kind === 'bottle') { const w = 40 + rnd() * 36; wob(c, [[x - w, base], [x - w, base - h * .55], [x - w * .4, base - h * .7], [x - w * .4, base - h], [x + w * .4, base - h], [x + w * .4, base - h * .7], [x + w, base - h * .55], [x + w, base]]); c.fill(); }
      else { const w = 10 + rnd() * 12; wob(c, [[x - w, base], [x - w, base - h], [x, base - h - w * 1.8], [x + w, base - h], [x + w, base]]); c.fill(); } }
    c.fillRect(-100, base, VW + 200, 600);
  }
  function build() {
    seed = 11; const L = {};
    L.sky = off(); { const c = L.sky.getContext('2d'); const g = c.createLinearGradient(0, 0, 0, VH); g.addColorStop(0, '#5a6488'); g.addColorStop(1, '#262b40'); c.fillStyle = g; c.fillRect(0, 0, VW, VH);
      c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 120; i++) { const r = .6 + rnd() * 1.6; c.globalAlpha = .2 + rnd() * .5; c.fillRect(rnd() * VW, rnd() * VH * .7, r, r); } c.globalAlpha = 1; }
    L.far = off(); { const c = L.far.getContext('2d'); spires(c, VH * .86, 'rgba(22,26,44,.45)', 'pencil', 14, 160, 420);
      const fg = c.createLinearGradient(0, VH * .55, 0, VH * .9); fg.addColorStop(0, 'rgba(90,100,136,0)'); fg.addColorStop(1, 'rgba(90,100,136,.55)'); c.fillStyle = fg; c.fillRect(0, VH * .55, VW, VH * .4); }
    L.mid = off(); { const c = L.mid.getContext('2d'); spires(c, VH * .96, 'rgba(12,14,26,.75)', 'bottle', 7, 110, 260); }
    L.ledge = off(); { const c = L.ledge.getContext('2d');
      wob(c, [[VW * .52, VH + 10], [VW * .55, VH * .8], [VW * .64, VH * .76], [VW * .8, VH * .77], [VW * .88, VH * .82], [VW * .9, VH + 10]]); c.fillStyle = '#151827'; c.fill(); c.strokeStyle = INK; c.lineWidth = 6; c.stroke();
      c.save(); c.clip(); c.strokeStyle = 'rgba(150,170,220,.12)'; c.lineWidth = 2; c.beginPath(); for (let i = -300; i < 700; i += 16) { c.moveTo(VW * .52 + i, VH); c.lineTo(VW * .52 + i + 300, VH * .7); } c.stroke(); c.restore();
      c.strokeStyle = 'rgba(143,163,214,.6)'; c.lineWidth = 4; c.beginPath(); c.moveTo(VW * .565, VH * .805); c.lineTo(VW * .64, VH * .772); c.lineTo(VW * .79, VH * .782); c.stroke(); }
    L.title = off(); { const c = L.title.getContext('2d'); const size = 230; c.save(); c.translate(VW * .42, VH * .5); c.rotate(-.06); c.font = size + 'px ' + FT; c.textAlign = 'center'; c.lineJoin = 'round';
      c.fillStyle = 'rgba(0,0,0,.45)'; c.fillText('INKBOUND', size * .06, size * .07); c.strokeStyle = INK; c.lineWidth = size * .14; c.strokeText('INKBOUND', 0, 0);
      const g = c.createLinearGradient(0, -size * .8, 0, 0); g.addColorStop(0, '#fffdf6'); g.addColorStop(1, '#e9dcb8'); c.fillStyle = g; c.fillText('INKBOUND', 0, 0);
      const w = c.measureText('INKBOUND').width; L.tw = w; c.fillStyle = INK; L.dripX = [];
      for (let i = 0; i < 11; i++) { const dx = -w / 2 + w * (.06 + rnd() * .88), dl = size * (.12 + rnd() * .42), dw = size * (.035 + rnd() * .03); L.dripX.push([dx, dl]);
        c.beginPath(); c.moveTo(dx - dw, -size * .04); c.lineTo(dx + dw, -size * .04); c.lineTo(dx + dw * .7, dl); c.arc(dx, dl, dw * .9, 0, Math.PI); c.closePath(); c.fill(); }
      c.font = '52px ' + FB; c.fillStyle = CREAM; c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowOffsetY = 3; c.fillText('a cursed notebook. no way out but up.', 0, VH * .14); c.restore(); }
    L.moon = document.createElement('canvas'); L.moon.width = L.moon.height = 200; { const c = L.moon.getContext('2d'); c.fillStyle = 'rgba(255,250,235,.95)'; c.beginPath(); c.arc(100, 100, 70, 0, 7); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.arc(126, 88, 62, 0, 7); c.fill(); }
    return L;
  }
  function hero(c, x, y, s, t, lx, ly) {
    c.save(); c.translate(x, y); c.scale(s, s); c.lineJoin = 'round'; c.lineCap = 'round';
    const br = Math.sin(t * 2.2) * .8; // breathing
    // scarf: wave travelling along it
    c.beginPath(); c.moveTo(-2, -26 + br); for (let i = 1; i <= 14; i++) { const u = i / 14; c.lineTo(-2 - u * 72, -26 + br - u * 4 + Math.sin(t * 7 - u * 6) * (2 + u * 7)); }
    c.strokeStyle = INK; c.lineWidth = 9; c.stroke(); c.strokeStyle = RED; c.lineWidth = 5.5; c.stroke();
    c.strokeStyle = INK; c.lineWidth = 3.6; c.beginPath(); c.moveTo(-4, -14); c.lineTo(-9, 0); c.moveTo(4, -14); c.lineTo(9, 0); c.stroke();
    wob(c, [[-11, -13 + br], [11, -13 + br], [7, -27 + br], [-7, -27 + br]]); c.fillStyle = '#4f7fd0'; c.fill(); c.strokeStyle = INK; c.lineWidth = 2.8; c.stroke();
    // pencil sword sways
    c.save(); c.translate(7, -21 + br); c.rotate(-.75 + Math.sin(t * 1.7) * .08); c.fillStyle = '#ecc94b'; c.fillRect(0, -3.2, 26, 6.4); c.strokeStyle = INK; c.lineWidth = 2; c.strokeRect(0, -3.2, 26, 6.4);
    c.fillStyle = '#f6d9a8'; wob(c, [[26, -3.2], [35, 0], [26, 3.2]]); c.fill(); c.stroke(); c.fillStyle = INK; wob(c, [[32, -1.2], [35, 0], [32, 1.2]]); c.fill(); c.fillStyle = '#e79aa6'; c.fillRect(-5, -3.2, 5, 6.4); c.strokeRect(-5, -3.2, 5, 6.4); c.restore();
    // head tilts a little toward the cursor
    c.save(); c.translate(0, -40 + br); c.rotate(lx * .12);
    c.save(); c.translate(2, 0); c.rotate(-.35); c.fillStyle = '#ecc94b'; c.fillRect(-3.4, -28, 6.8, 18); c.fillStyle = '#e79aa6'; c.fillRect(-3.4, -33, 6.8, 5.5); c.strokeStyle = INK; c.lineWidth = 2.2; c.strokeRect(-3.4, -33, 6.8, 23); c.restore();
    c.beginPath(); c.arc(0, 0, 16, 0, 7); c.fillStyle = '#fffdf6'; c.fill(); c.strokeStyle = INK; c.lineWidth = 3.2; c.stroke();
    const ex = lx * 3.2, ey = ly * 2.6, bl = blink > 0 ? .15 : 1;
    c.fillStyle = INK; c.beginPath(); c.ellipse(6.5 + ex, -1 + ey, 2.8, 4.4 * bl, 0, 0, 7); c.ellipse(-2 + ex, -1 + ey, 2.8, 4.4 * bl, 0, 0, 7); c.fill();
    if (bl === 1) { c.fillStyle = '#fff'; c.beginPath(); c.arc(7.3 + ex, -2.6 + ey, .9, 0, 7); c.arc(-1.2 + ex, -2.6 + ey, .9, 0, 7); c.fill(); }
    c.fillStyle = 'rgba(217,85,63,.4)'; c.beginPath(); c.arc(10, 6, 3.2, 0, 7); c.fill();
    c.restore(); c.restore();
  }
  function seedMotes() { motes = []; for (let i = 0; i < 85; i++) motes.push({ x: -300 + Math.random() * (VW + 600), y: Math.random() * VH, vx: (Math.random() - .5) * 12, vy: -8 - Math.random() * 22, r: .8 + Math.random() * 2.6, ph: Math.random() * 7, depth: .3 + Math.random() * .9 }); }
  function frame(now) {
    if (!cv) return; raf = requestAnimationFrame(frame);
    const t = (now - t0) / 1000, dt = Math.min(.05, (now - (frame.last || now)) / 1000); frame.last = now;
    const W = cv.clientWidth, H = cv.clientHeight, dpr = Math.min(2, window.devicePixelRatio || 1);
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const sc = Math.min(W / VW, H / VH) * 1.0, ox = (W - VW * sc) / 2, oy = (H - VH * sc) / 2;
    mouse.sx += (mouse.x - mouse.sx) * Math.min(1, dt * 4); mouse.sy += (mouse.y - mouse.sy) * Math.min(1, dt * 4);
    const px = (mouse.sx / VW - .5), py = (mouse.sy / VH - .5);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); { const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5a6488'); g.addColorStop(.55, '#3a4262'); g.addColorStop(1, '#0c0e1a'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
    ctx.setTransform(dpr * sc, 0, 0, dpr * sc, dpr * ox, dpr * oy);
    const L = layers; const xs = Math.ceil(ox / sc / VW) + 1; const layer = (img, f, tile) => { for (let k = tile ? -xs : 0; k <= (tile ? xs : 0); k++) ctx.drawImage(img, k * VW - px * f * 60, -py * f * 30); };
    if (oy > 0) { ctx.fillStyle = '#0c0e1a'; ctx.fillRect(-ox / sc - 10, VH - 5, W / sc + 20, oy / sc + 20); }
    layer(L.sky, .15, true);
    // moon with breathing glow
    { const mx = VW * .78 - px * 14, my = VH * .22 - py * 8, gl = 1 + Math.sin(t * 1.3) * .08; const g = ctx.createRadialGradient(mx, my, 40, mx, my, 220 * gl); g.addColorStop(0, 'rgba(255,245,220,.35)'); g.addColorStop(1, 'rgba(255,245,220,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(mx, my, 220 * gl, 0, 7); ctx.fill();
      ctx.drawImage(L.moon, mx - 100, my - 100); }
    layer(L.far, .35, true);
    // drifting fog bands
    for (let i = 0; i < 3; i++) { const fx = ((t * (14 + i * 9) + i * 500) % (VW + 900)) - 600 - px * 40, fy = VH * (.66 + i * .07);
      const g = ctx.createRadialGradient(fx, fy, 10, fx, fy, 420); g.addColorStop(0, 'rgba(150,160,200,.16)'); g.addColorStop(1, 'rgba(150,160,200,0)'); ctx.fillStyle = g; ctx.fillRect(fx - 420, fy - 420, 840, 840); }
    layer(L.mid, .6, true);
    layer(L.ledge, .9);
    // hero, eyes on the cursor
    blink -= dt; if (blink < -3 - Math.random() * 2) blink = .12;
    { const hx = VW * .71 - px * 54, hy = VH * .77 - py * 27; const dx = mouse.sx - hx, dy = mouse.sy - (hy - 104), d = Math.hypot(dx, dy) || 1; hero(ctx, hx, hy, 2.6, t, Math.max(-1, Math.min(1, dx / d * Math.min(1, d / 200))), Math.max(-1, Math.min(1, dy / d * Math.min(1, d / 200)))); }
    // title gently bobbing, occasional ink drip falling off a letter
    { const by = Math.sin(t * 1.1) * 4; ctx.drawImage(L.title, -px * 20, by - py * 10);
      if (Math.random() < dt * .9) { const d = L.dripX[Math.floor(Math.random() * L.dripX.length)], a = -.06; drips.push({ x: VW * .42 + d[0] * Math.cos(a) - d[1] * Math.sin(a), y: VH * .5 + d[0] * Math.sin(a) + d[1] * Math.cos(a) + by, vy: 0, r: 5 + Math.random() * 5 }); }
      ctx.fillStyle = INK; for (const p of drips) { p.vy += 900 * dt; p.y += p.vy * dt; ctx.beginPath(); ctx.ellipse(p.x - px * 20, p.y, p.r * .8, p.r * (1 + Math.min(1.5, p.vy / 600)), 0, 0, 7); ctx.fill(); } drips = drips.filter(p => p.y < VH + 40); }
    // glowing motes: drift up, wobble, flee the cursor
    for (const m of motes) {
      const dx = m.x - mouse.sx, dy = m.y - mouse.sy, d2 = dx * dx + dy * dy;
      if (d2 < 160 * 160) { const d = Math.sqrt(d2) || 1, f = (160 - d) / 160 * 900 * dt; m.vx += dx / d * f; m.vy += dy / d * f; }
      m.vx *= Math.pow(.6, dt); m.vy += ((-12 - m.depth * 18) - m.vy) * dt * .8;
      m.x += (m.vx + Math.sin(t * 1.3 + m.ph) * 10) * dt; m.y += m.vy * dt;
      const xl = -ox / sc - 20, xr = VW + ox / sc + 20; if (m.y < -20 - oy / sc) { m.y = VH + oy / sc + 20; m.x = xl + Math.random() * (xr - xl); } if (m.x < xl) m.x = xr; if (m.x > xr) m.x = xl;
      const a = .35 + .45 * Math.abs(Math.sin(t * 1.7 + m.ph)), R = m.r * (1.1 + m.depth * .8);
      const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, R * 3); g.addColorStop(0, 'rgba(215,228,255,' + a + ')'); g.addColorStop(1, 'rgba(215,228,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(m.x, m.y, R * 3, 0, 7); ctx.fill();
    }
    // vignette
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); const vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .75); vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }
  function start(canvas) {
    cv = canvas; ctx = cv.getContext('2d'); layers = build(); seedMotes(); t0 = performance.now(); frame.last = 0;
    onMove = e => { const W = cv.clientWidth, H = cv.clientHeight, sc = Math.min(W / VW, H / VH), ox = (W - VW * sc) / 2, oy = (H - VH * sc) / 2; const p = e.touches ? e.touches[0] : e; mouse.x = (p.clientX - ox) / sc; mouse.y = (p.clientY - oy) / sc; };
    window.addEventListener('pointermove', onMove); window.addEventListener('touchmove', onMove, { passive: true });
    cancelAnimationFrame(raf); raf = requestAnimationFrame(frame);
  }
  function stop() { cancelAnimationFrame(raf); raf = 0; if (onMove) { window.removeEventListener('pointermove', onMove); window.removeEventListener('touchmove', onMove); } cv = null; }
  return { start, stop };
})();
