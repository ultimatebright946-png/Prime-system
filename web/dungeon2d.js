'use strict';
// Playable 2D dungeon fight (canvas). Move: WASD/arrows or on-screen stick. Attack: Space/J or ⚔. Dash: K/Shift or ➤. Shadow burst: L or ✦.
(function () {
  var MF = window.MF; if (!MF) return; var h = MF.h;
  var RANKS = ['E', 'D', 'C', 'B', 'A', 'S'];
  function game(host) {
    var W = 360, H = 560, cv = h('canvas', { width: W, height: H, class: 'd2d' }); var ctx = cv.getContext('2d');
    var hud = h('div', { class: 'd2d-hud' }), msg = h('div', { class: 'd2d-msg' });
    var keys = {}, stick = { x: 0, y: 0 }, P, E, FX, wave, t, over, run = true, raf, shake = 0, score = 0, rank = 0, last = performance.now(), best = 0;
    try { best = Number(localStorage.getItem('d2dbest') || 0); } catch (e) {}
    function reset() { P = { x: W / 2, y: H - 110, hp: 100, max: 100, mana: 100, cd: 0, dash: 0, inv: 0, face: -1, atk: 0 }; E = []; FX = []; wave = 0; t = 0; over = false; score = 0; shake = 0; next(); }
    function next() { wave++; rank = Math.min(5, Math.floor((wave - 1) / 2)); var boss = wave % 5 === 0, n = boss ? 1 : 3 + wave;
      for (var i = 0; i < n; i++) E.push(boss ? { x: W / 2, y: 70, r: 30, hp: 260 + wave * 30, max: 260 + wave * 30, sp: 45, boss: 1, hit: 0, cd: 0, c: '#ff2a6d' } : { x: 30 + Math.random() * (W - 60), y: -20 - Math.random() * 160, r: 12, hp: 24 + wave * 6, max: 24 + wave * 6, sp: 40 + wave * 4 + Math.random() * 25, hit: 0, cd: 0, c: ['#7c5cff', '#00d4ff', '#ff7a2a'][i % 3] });
      say(boss ? 'BOSS — ' + RANKS[rank] + '-RANK GATE' : 'Wave ' + wave + ' · ' + RANKS[rank] + '-Rank'); }
    function say(s) { msg.textContent = s; msg.classList.remove('on'); void msg.offsetWidth; msg.classList.add('on'); }
    function boom(x, y, c, n) { for (var i = 0; i < (n || 14); i++) { var a = Math.random() * 6.28, s = 40 + Math.random() * 160; FX.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 0.5 + Math.random() * 0.4, c: c }); } }
    function attack() { if (over || P.cd > 0) return; P.cd = 0.32; P.atk = 0.18; var R = 62; boom(P.x, P.y - 20, '#9be7ff', 6);
      E.forEach(function (e) { var dx = e.x - P.x, dy = e.y - P.y; if (dx * dx + dy * dy < (R + e.r) * (R + e.r)) { e.hp -= 22; e.hit = 0.15; e.x += dx * 0.25; e.y += dy * 0.25; boom(e.x, e.y, e.c, 8); shake = 5; } }); }
    function dash() { if (over || P.dash > 0 || P.mana < 15) return; P.mana -= 15; P.dash = 0.18; P.inv = 0.3; boom(P.x, P.y, '#7c5cff', 10); }
    function burst() { if (over || P.mana < 50) return; P.mana -= 50; shake = 14; boom(P.x, P.y, '#b388ff', 50); FX.push({ ring: 1, x: P.x, y: P.y, l: 0.5, r: 0 }); E.forEach(function (e) { e.hp -= 60; e.hit = 0.3; boom(e.x, e.y, e.c, 10); }); say('ARISE!'); }
    function upd(d) {
      t += d; P.cd -= d; P.atk -= d; P.inv -= d; P.mana = Math.min(100, P.mana + 8 * d); shake *= 0.88;
      var dx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0) + stick.x, dy = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0) + stick.y, m = Math.hypot(dx, dy) || 1, sp = P.dash > 0 ? 520 : 170; P.dash -= d;
      if (dx || dy) { P.x += dx / m * sp * d; P.y += dy / m * sp * d; if (dx) P.face = dx > 0 ? 1 : -1; }
      P.x = Math.max(14, Math.min(W - 14, P.x)); P.y = Math.max(40, Math.min(H - 20, P.y));
      E.forEach(function (e) { e.hit -= d; e.cd -= d; var ax = P.x - e.x, ay = P.y - e.y, dist = Math.hypot(ax, ay) || 1; e.x += ax / dist * e.sp * d; e.y += ay / dist * e.sp * d;
        if (dist < e.r + 12 && e.cd <= 0 && P.inv <= 0) { e.cd = 0.7; P.hp -= e.boss ? 16 : 7; P.inv = 0.4; shake = 8; boom(P.x, P.y, '#ff2a6d', 10); } });
      E = E.filter(function (e) { if (e.hp <= 0) { score += e.boss ? 500 : 40; P.mana = Math.min(100, P.mana + 12); boom(e.x, e.y, e.c, e.boss ? 60 : 18); if (e.boss) shake = 18; return false; } return true; });
      FX.forEach(function (f) { f.l -= d; if (f.ring) f.r += 520 * d; else { f.x += f.vx * d; f.y += f.vy * d; } }); FX = FX.filter(function (f) { return f.l > 0; });
      if (!E.length) next();
      if (P.hp <= 0) { over = true; if (score > best) { best = score; try { localStorage.setItem('d2dbest', String(best)); } catch (e) {} } say('YOU DIED · score ' + score + ' · tap to retry'); }
      hud.textContent = 'HP ' + Math.max(0, Math.ceil(P.hp)) + '   MANA ' + Math.floor(P.mana) + '   WAVE ' + wave + '   SCORE ' + score + '   BEST ' + best;
    }
    function draw() {
      ctx.save(); ctx.clearRect(0, 0, W, H); ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake);
      var g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a0620'); g.addColorStop(1, '#13082e'); ctx.fillStyle = g; ctx.fillRect(-20, -20, W + 40, H + 40);
      ctx.strokeStyle = 'rgba(124,92,255,.12)'; ctx.lineWidth = 1; for (var i = 0; i < W; i += 40) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, H); ctx.stroke(); } for (var j = (t * 20) % 40; j < H; j += 40) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(W, j); ctx.stroke(); }
      ctx.shadowBlur = 18;
      E.forEach(function (e) { ctx.shadowColor = e.c; ctx.fillStyle = e.hit > 0 ? '#fff' : e.c; ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.28); ctx.fill(); ctx.fillStyle = '#000'; ctx.fillRect(e.x - e.r * .5, e.y - 3, 4, 4); ctx.fillRect(e.x + e.r * .2, e.y - 3, 4, 4);
        ctx.shadowBlur = 0; ctx.fillStyle = '#300'; ctx.fillRect(e.x - e.r, e.y - e.r - 9, e.r * 2, 4); ctx.fillStyle = '#ff2a6d'; ctx.fillRect(e.x - e.r, e.y - e.r - 9, e.r * 2 * Math.max(0, e.hp / e.max), 4); ctx.shadowBlur = 18; });
      if (!over) { ctx.shadowColor = '#00d4ff'; ctx.globalAlpha = P.inv > 0 ? .5 : 1; ctx.fillStyle = '#e8f6ff'; ctx.fillRect(P.x - 8, P.y - 22, 16, 28); ctx.fillStyle = '#00d4ff'; ctx.fillRect(P.x - 8, P.y - 22, 16, 6); ctx.globalAlpha = 1;
        if (P.atk > 0) { ctx.strokeStyle = '#9be7ff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(P.x, P.y - 8, 52, P.face > 0 ? -1.2 : Math.PI - 1.2, P.face > 0 ? 1.2 : Math.PI + 1.2); ctx.stroke(); } }
      FX.forEach(function (f) { if (f.ring) { ctx.strokeStyle = 'rgba(179,136,255,' + f.l * 2 + ')'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.28); ctx.stroke(); } else { ctx.shadowColor = f.c; ctx.fillStyle = f.c; ctx.globalAlpha = Math.min(1, f.l * 2); ctx.fillRect(f.x, f.y, 3, 3); ctx.globalAlpha = 1; } });
      ctx.restore();
    }
    function loop(now) { if (!run) return; var d = Math.min(0.05, (now - last) / 1000); last = now; if (!over) upd(d); else { FX.forEach(function (f) { f.l -= d; }); } draw(); raf = requestAnimationFrame(loop); }
    function key(ev, down) { var k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key; if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].indexOf(k) > -1) ev.preventDefault(); keys[k] = down;
      if (down) { if (k === ' ' || k === 'j') attack(); if (k === 'k' || k === 'Shift') dash(); if (k === 'l') burst(); if (over && k === 'Enter') reset(); } }
    var kd = function (e) { key(e, true); }, ku = function (e) { key(e, false); }; window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    // touch stick
    var pad = h('div', { class: 'd2d-pad' }), knob = h('div', { class: 'd2d-knob' }); pad.appendChild(knob); var sid = null;
    function sp(e) { var r = pad.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / (r.width / 2), y = (e.clientY - r.top - r.height / 2) / (r.height / 2), m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; } stick.x = Math.abs(x) < .15 ? 0 : x; stick.y = Math.abs(y) < .15 ? 0 : y; knob.style.transform = 'translate(' + x * 28 + 'px,' + y * 28 + 'px)'; }
    pad.addEventListener('pointerdown', function (e) { sid = e.pointerId; pad.setPointerCapture(sid); sp(e); }); pad.addEventListener('pointermove', function (e) { if (e.pointerId === sid) sp(e); });
    function rel() { sid = null; stick.x = stick.y = 0; knob.style.transform = ''; } pad.addEventListener('pointerup', rel); pad.addEventListener('pointercancel', rel);
    function btn(label, fn, cls) { var b = h('button', { type: 'button', class: 'd2d-btn ' + cls, text: label }); b.addEventListener('pointerdown', function (e) { e.preventDefault(); fn(); }); return b; }
    cv.addEventListener('pointerdown', function () { if (over) reset(); });
    var ctl = h('div', { class: 'd2d-ctl' }, pad, h('div', { class: 'd2d-btns' }, btn('✦', burst, 'ult'), btn('➤', dash, 'dsh'), btn('⚔', attack, 'atk')));
    host.appendChild(h('div', { class: 'd2d-wrap' }, hud, h('div', { class: 'd2d-stage' }, cv, msg), ctl, h('p', { class: 'd2d-help', text: 'WASD / arrows move · Space attack · K dash · L shadow burst · every 5th wave is a boss' })));
    reset(); raf = requestAnimationFrame(loop);
    return function () { run = false; cancelAnimationFrame(raf); window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); };
  }
  var stop = null;
  MF.views.arena = function () {
    var root = document.getElementById('view'); if (stop) stop();
    root.appendChild(MF.head('Dungeon Arena', 'Fight the gate yourself — real-time 2D combat.')); stop = game(root);
    window.addEventListener('hashchange', function once() { window.removeEventListener('hashchange', once); if (stop) { stop(); stop = null; } });
  };
  function addNav() { var nav = document.getElementById('nav'); if (!nav || nav.querySelector('[data-r=arena]')) return; var head = nav.querySelector('.navhead'); var a = h('a', { href: '#/arena', 'data-r': 'arena' }, h('span', { text: '⚔ Dungeon Arena' })); nav.insertBefore(a, head || null); }
  if (document.readyState !== 'loading') setTimeout(addNav, 400); else document.addEventListener('DOMContentLoaded', function () { setTimeout(addNav, 400); });
})();
