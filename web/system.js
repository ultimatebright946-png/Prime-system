"use strict";
// ARCHITECT · System interface: boot splash, particle background, and the Solo Leveling pages
// (Home, Status Window, Dungeon Breaks, Monarchs, Association). All numbers come from the real /api endpoints.
(function () {
  var MF = window.MF, h = MF.h, api = MF.api, state = MF.state, NF = MF.NF || new Intl.NumberFormat();
  var reduce = false; try { reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
  var view = function () { return document.getElementById('view'); };
  function reg(name, fn) { (MF.views || (MF.views = {}))[name] = fn; }
  function rankClass(r) { r = String(r || 'E').replace(/-Rank/i, '').replace(/^Unawakened$/i, 'E'); return 'rk-' + r; }
  function badge(r) { return h('span', { class: 'rk-badge ' + rankClass(r), text: String(r || 'E').replace(/-Rank/i, '') }); }
  function barline(label, right, cur, max, cls) { return h('div', { class: 'barline' }, h('div', { class: 'lab' }, h('span', { text: label }), h('span', { text: right })), MF.bar(cur, max, cls || '', label)); }
  function row(k, v) { return h('div', { class: 'srow' }, h('span', { text: k }), h('b', { text: String(v == null ? '-' : v) })); }
  function win(title, kids) { var w = h('section', { class: 'win' }); if (title) w.appendChild(h('h2', { class: 'win-title', text: title })); (kids || []).forEach(function (k) { if (k) w.appendChild(k); }); return w; }
  function eta(ms) { var s = Math.max(0, Math.floor((ms - Date.now()) / 1000)), m = Math.floor(s / 60), hh = Math.floor(m / 60); return hh ? hh + 'h ' + (m % 60) + 'm' : m + 'm ' + (s % 60) + 's'; }
  function until(ms) { var m = Math.ceil(ms / 60000), d = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60); return d ? d + 'd ' + hh + 'h' : hh ? hh + 'h ' + (m % 60) + 'm' : m + 'm'; }
  function session(k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) { return null; } }

  // ---------------------------------------------------------------- boot splash
  function splash() {
    if (reduce || session('sysboot') || /login\//.test(location.hash)) return;
    session('sysboot', '1');
    var root = h('div', { id: 'sys-splash', role: 'dialog', 'aria-label': 'System notification' });
    var tx = h('div', { class: 'tx' }), box = h('div', { class: 'box' }, h('div', { class: 'hd', text: 'NOTIFICATION' }), tx), arise = h('div', { class: 'arise', text: 'ARISE' });
    var skip = h('button', { class: 'skip', type: 'button', text: 'Skip' });
    root.appendChild(h('div', { class: 'scan' })); root.appendChild(box); root.appendChild(arise); root.appendChild(skip); document.body.appendChild(root);
    var done = false, timers = [];
    function finish() { if (done) return; done = true; timers.forEach(clearTimeout); root.classList.add('out'); setTimeout(function () { if (root.parentNode) root.parentNode.removeChild(root); }, 800); }
    skip.addEventListener('click', finish);
    function type(text, cb) { var i = 0; (function step() { if (done) return; tx.textContent = text.slice(0, ++i); if (i < text.length) timers.push(setTimeout(step, 22)); else if (cb) timers.push(setTimeout(cb, 350)); })(); }
    function ask(declined) {
      var btns = h('div', { class: 'btns' }), yes = h('button', { class: 'btn', type: 'button', text: 'Accept' }), no = h('button', { class: 'btn quiet', type: 'button', text: 'Decline' });
      btns.appendChild(yes); btns.appendChild(no); box.appendChild(btns);
      yes.addEventListener('click', function () { box.removeChild(btns); root.classList.add('go'); timers.push(setTimeout(finish, 1300)); });
      no.addEventListener('click', function () { box.removeChild(btns); root.classList.remove('shake'); void root.offsetWidth; root.classList.add('shake'); type('Declining is not permitted. You have acquired the qualifications to be a Player. Will you accept?', function () { ask(true); }); });
      yes.focus();
    }
    timers.push(setTimeout(function () { type('You have acquired the qualifications to be a Player. Will you accept?', ask); }, 450));
  }

  // ---------------------------------------------------------------- particle background (blue motes + violet shadow wisps)
  function particles() {
    if (reduce) return;
    var c = document.createElement('canvas'); c.id = 'bgfx'; c.setAttribute('aria-hidden', 'true'); document.body.insertBefore(c, document.body.firstChild);
    var x = c.getContext && c.getContext('2d'); if (!x) return;
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2), P = [], N = 0, raf = 0, last = 0;
    function size() { W = window.innerWidth; H = window.innerHeight; c.width = W * dpr; c.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); N = Math.round(Math.min(70, Math.max(26, W * H / 22000))); while (P.length < N) P.push(spawn(true)); P.length = N; }
    function spawn(any) { var v = Math.random() < .22; return { x: Math.random() * W, y: any ? Math.random() * H : H + 10, r: v ? 1.6 + Math.random() * 2.4 : .6 + Math.random() * 1.6, vy: (v ? .18 : .12) + Math.random() * .3, vx: (Math.random() - .5) * .18, a: .2 + Math.random() * .6, v: v, p: Math.random() * 6.28 }; }
    function frame(t) {
      raf = requestAnimationFrame(frame); if (t - last < 33) return; last = t; x.clearRect(0, 0, W, H);
      for (var i = 0; i < P.length; i++) {
        var p = P[i]; p.y -= p.vy; p.x += p.vx + Math.sin(t / 1800 + p.p) * .12; if (p.y < -12) P[i] = spawn(false);
        var al = p.a * (0.6 + 0.4 * Math.sin(t / 700 + p.p));
        x.beginPath(); x.fillStyle = p.v ? 'rgba(138,92,246,' + al * .8 + ')' : 'rgba(120,200,255,' + al + ')'; x.shadowColor = p.v ? '#8a5cf6' : '#45b0ff'; x.shadowBlur = p.v ? 14 : 8; x.arc(p.x, p.y, p.r, 0, 6.283); x.fill();
      }
    }
    function start() { if (!raf && !document.hidden) raf = requestAnimationFrame(frame); } function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; }
    size(); start(); window.addEventListener('resize', size); document.addEventListener('visibilitychange', function () { document.hidden ? stop() : start(); });
  }

  // ---------------------------------------------------------------- re-play the "window open" animation on every page change
  function pageAnim() {
    window.addEventListener('hashchange', function () { var v = view(); if (!v || reduce) return; v.style.animation = 'none'; void v.offsetWidth; v.style.animation = ''; });
  }

  // ---------------------------------------------------------------- extra nav entries
  function addNav() {
    var nav = document.getElementById('nav'); if (!nav) return; var head = nav.querySelector('.navhead'); if (!head) return;
    [['gates', 'Dungeon Breaks', 'M12 2l9 5v10l-9 5-9-5V7zM12 8v8M8 10l4 2 4-2'], ['association', 'Association', 'M12 3a9 9 0 100 18 9 9 0 000-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18']].forEach(function (n) {
      var s = MFART.s('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', class: 'ic' }); s.appendChild(MFART.s('path', { d: n[2], fill: 'none', stroke: 'currentColor', 'stroke-width': '1.8', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
      nav.insertBefore(h('a', { href: '#/' + n[0], 'data-r': n[0] }, s, h('span', { text: n[1] })), head);
    });
  }

  // ---------------------------------------------------------------- live gates (Dungeon Breaks)
  function gateRow(g) {
    return h('div', { class: 'gate pulse ' + rankClass(g.rank), role: 'listitem' }, badge(g.rank + '-Rank'),
      h('div', {}, h('div', { class: 'env', text: g.env || 'Unknown gate' }), h('div', { class: 'meta', text: (g.where || 'the world') + (g.boss ? ' · Boss: ' + g.boss : '') + (g.minLevel ? ' · Lv ' + g.minLevel + '+' : '') })),
      h('div', { class: 'eta', text: 'closes in ' + eta(g.expires) }));
  }
  function gatesInto(holder, limit) {
    holder.appendChild(MF.loading());
    api('/api/gates').then(function (r) {
      MF.clear(holder); if (!r || !r.ok) { holder.appendChild(MF.empty('Gate data is unavailable right now.')); return; }
      var list = (r.gates || []).slice(0, limit || 50);
      if (r.wat && r.wat.live) holder.appendChild(h('div', { class: 'sysnote' }, h('b', { text: 'W.A.T. FRIDAY' }), 'Live now. Double XP is active.'));
      else if (r.wat) holder.appendChild(h('p', { class: 'small muted', text: 'W.A.T. Friday opens in ' + until(r.wat.opensIn) + ' (Fridays 18:00 West Africa Time).' }));
      if (!list.length) holder.appendChild(MF.empty('No gates are open. A new one appears about every 7 hours' + (r.next ? ' (next check in ' + eta(r.next) + ')' : '') + '.'));
      else { var box = h('div', { role: 'list' }); list.forEach(function (g) { box.appendChild(gateRow(g)); }); holder.appendChild(box); }
      holder.appendChild(h('p', { class: 'small muted', text: 'Enter a gate on WhatsApp with .enter <id>. See them all with .dungeons' }));
    });
  }
  reg('gates', function () {
    var v = view(); v.appendChild(MF.head('Dungeon Breaks', 'Gates open at random across registered groups.'));
    var holder = h('section', { class: 'win' }); v.appendChild(holder); gatesInto(holder, 50);
  });

  // ---------------------------------------------------------------- Association
  reg('association', function () {
    var v = view(); v.appendChild(MF.head('Hunter Association', 'Every country has its own branch and its Greatest Hunter.'));
    var holder = h('div'); v.appendChild(holder); holder.appendChild(MF.loading());
    api('/api/association').then(function (r) {
      MF.clear(holder); if (!r || !r.ok) { holder.appendChild(MF.empty('Association data is unavailable.')); return; }
      var a = h('section', { class: 'win' }, h('h2', { class: 'win-title', text: 'Greatest hunters' })), list = h('div', { class: 'grid' });
      (r.branches || []).forEach(function (b, i) { list.appendChild(h('div', { class: 'lbrow' + (i === 0 ? ' top1' : '') }, h('span', { class: 'rk', text: String(i + 1) }), h('div', { class: 'nm' }, h('b', { text: b.country }), h('div', { class: 'sub muted', text: b.greatest + ' · ' + b.count + ' hunters' })), h('span', { class: 'val', text: NF.format(b.power) + ' PWR' }))); });
      a.appendChild((r.branches || []).length ? list : MF.empty('No hunters registered yet.')); holder.appendChild(a);
      holder.appendChild(h('p', { class: 'small muted', text: 'Your branch comes from your phone code. Change it on WhatsApp with .setcountry <name>.' }));
    });
  });

  // ---------------------------------------------------------------- Monarchs
  reg('knights', function () {
    var v = view(); v.appendChild(MF.head('Monarchs and Rulers', 'Eighteen seats of absolute authority. Armies never grow past 50 units.'));
    var holder = h('div'); v.appendChild(holder); holder.appendChild(MF.loading());
    api('/api/monarchs').then(function (r) {
      MF.clear(holder); if (!r || !r.ok) { holder.appendChild(MF.empty('Unavailable.')); return; }
      holder.appendChild(win('The court', [row('Queen', (r.queen && r.queen.name) || 'Vacant'), h('p', { class: 'muted small', text: (r.queen && r.queen.note) || '' }), row('Grand Marshal of the King', r.creatorMarshal || 'Vacant'), row('Army maximum', (r.armyMax || 50) + ' units')]));
      [['monarch', 'Monarchs'], ['ruler', 'Rulers']].forEach(function (k) {
        var g = h('div', { class: 'grid g2' });
        (r.seats || []).filter(function (s) { return s.kind === k[0]; }).forEach(function (s) {
          var who = s.holder ? (s.holder.name || s.holder) : null;
          g.appendChild(h('article', { class: 'win' }, h('div', { class: 'player' }, h('span', { class: 'rk-badge rk-' + (k[0] === 'monarch' ? 'Monarch' : 'Ruler'), text: k[0] === 'monarch' ? 'M' : 'R' }), h('div', {}, h('div', { class: 'nm', text: s.title }), h('div', { class: 'ttl', text: s.name }))),
            h('p', { class: 'muted small', text: s.aura || '' }), h('p', { class: 'small', text: (s.abilities || []).join(' · ') }),
            h('p', { class: 'small' }, h('span', { class: 'tag ' + (who ? 'em' : ''), text: who ? 'Held by ' + who : 'Vacant' }), ' ', h('span', { class: 'tag', text: 'Grand Marshal: ' + (s.marshal || 'none') }))));
        });
        holder.appendChild(h('section', { class: 'section' }, h('header', {}, h('h2', { text: k[1] })), g));
      });
      if ((r.vessels || []).length) holder.appendChild(win('Grand Marshals (vessels)', r.vessels.map(function (x) { return row(x.name, (x.marshal ? 'Grand Marshal of ' : 'Vessel of ') + x.title); })));
      var lb = h('div'); holder.appendChild(win('Monarch & Ruler leaderboard', [h('p', { class: 'muted small', text: 'Ranked by army war points (.armywar). Separate from the hunter leaderboard.' }), lb]));
      api('/api/mrlb').then(function (m) { if (!m || !m.ok || !(m.list || []).length) { lb.appendChild(MF.empty('No Monarchs or Rulers seated yet.')); return; } m.list.forEach(function (x) { lb.appendChild(row('#' + x.rank + ' ' + x.name + ' · ' + x.title, x.wins + 'W/' + x.losses + 'L · ' + x.points + ' pts · ' + x.units + '/' + m.armyMax + ' units')); }); });
    });
  });

  // ---------------------------------------------------------------- Achievements and what's new
  reg('achievements', function () {
    var v = view(); v.appendChild(MF.head('Achievements & new features', 'Achievements unlock by themselves while you play. Check yours with .achievements in the bot.'));
    v.appendChild(win('New in the bot', [row('.pvp4', '4-player free-for-all PvP, last one standing wins'), row('.p4 <action> <target#>', 'take your turn in a 4-player fight'), row('.armywar @player', 'Monarchs and Rulers fight with their armies'), row('.mrlb', 'Monarch & Ruler leaderboard (separate from .lb)'), row('.manaf', 'total mana of the group chat'), row('.setmarshal @player', 'choose your Grand Marshal (second in command)'), row('.achievements', 'your achievements and progress'), row('.stopannounce', 'stop a running .announceall'), row('Cards', 'wild cards now appear with their picture')]));
    var holder = h('div'); v.appendChild(holder); holder.appendChild(MF.loading());
    api('/api/achievements').then(function (r) { MF.clear(holder); if (!r || !r.ok) { holder.appendChild(MF.empty('Unavailable.')); return; } holder.appendChild(win('All achievements (' + r.list.length + ')', r.list.map(function (a) { return row(a.icon + ' ' + a.name + ' — ' + a.desc, a.gold ? NF.format(a.gold) + ' Gold' : 'Honour'); }))); });
  });

  // ---------------------------------------------------------------- Status Window
  reg('awakening', function () {
    var v = view(); v.appendChild(MF.head('Status Window', 'Only you can see this.')); if (MF.need()) return;
    var holder = h('div'); v.appendChild(holder); holder.appendChild(MF.loading());
    api('/api/me').then(function (r) {
      MF.clear(holder); var m = r && r.me; if (!m) { holder.appendChild(MF.empty('Could not load your status.')); return; }
      var x = m.hunter || {};
      var left = h('div', {}, win('Status', [
        h('div', { class: 'player' }, MF.avatar(m.pfp, m.name), h('div', {}, h('div', { class: 'nm', text: m.name }), h('div', { class: 'ttl' }, badge(x.rank), h('span', { text: (x.raceIcon || '') + ' ' + (x.race || '') + ' · ' + (x.clsIcon || '') + ' ' + (x.cls || '') })))),
        h('div', { class: 'lvl' }, h('small', { text: 'LEVEL' }), h('b', { text: String(m.level) })),
        barline('XP', NF.format(m.xp) + ' / ' + NF.format(m.xpNeeded), m.xp, m.xpNeeded),
        h('div', { class: 'statgrid' }, MF.stat('STR', x.str), MF.stat('AGI', x.agi), MF.stat('INT', x.int), MF.stat('VIT', x.vit), MF.stat('DEF', x.def), MF.stat('SENSE', x.sense)),
        row('Available points', x.points), row('HP / MP', (x.hp || 0) + ' / ' + (x.mp || 0)), row('Combat power', NF.format(x.power || 0)), row('Affinity', x.affinity), row('Mana pool', NF.format(x.manaPool || 0)), row('Country', x.country || 'by phone code'),
        h('p', { class: 'small muted', text: 'Spend points on WhatsApp: .allocate <stat> <n>. Open the window there with .stats' })]));
      var right = h('div', {}, win('Record', [row('Fights won', x.wins), row('Kills', x.kills), row('Duels won', x.pvp), row('Dungeons cleared', x.dungeons), row('Gold', NF.format(m.coins))]),
        win('Inventory', [row('Mana stones', (x.cur && x.cur.stones) || 0), row('Weapon', x.weapon || 'none')].concat(Object.keys(x.minerals || {}).map(function (k) { return row(k, x.minerals[k]); }))));
      holder.appendChild(h('div', { class: 'cols2' }, left, right));
    });
  });


  // ---------------------------------------------------------------- Skills and Inventory (replace the old pages)
  reg('skills', function () {
    var v = view(); v.appendChild(MF.head('Skills', 'Your class and affinity skills.')); if (MF.need()) return;
    var holder = h('div'); v.appendChild(holder); holder.appendChild(MF.loading());
    api('/api/skills').then(function (r) {
      MF.clear(holder); if (!r || !r.ok) { holder.appendChild(MF.empty('Could not load skills.')); return; }
      holder.appendChild(h('div', { class: 'sysnote' }, h('b', { text: r.cls }), 'Affinity: ' + r.affinity));
      var g = h('div', { class: 'grid g2' });
      r.skills.forEach(function (k) { g.appendChild(h('article', { class: 'win' }, h('div', { class: 'player' }, h('span', { class: 'rk-badge ' + (k.unlocked ? 'rk-C' : 'rk-E'), text: 'Lv' + k.lvl }), h('div', {}, h('div', { class: 'nm', text: k.name }), h('div', { class: 'ttl', text: (k.sys || '') + (k.unlocked ? ' · skill level ' + k.up : ' · locked') }))), h('p', { class: 'small muted', text: 'Mana ' + k.mp + ' · cooldown ' + k.cd + ' · power x' + k.pow })));
      });
      holder.appendChild(g); holder.appendChild(h('p', { class: 'small muted', text: 'Upgrade on WhatsApp with .upgradeskill <name>.' }));
    });
  });
  reg('inventory', function () {
    var v = view(); v.appendChild(MF.head('Inventory', 'Mana stones, minerals and weapons.')); if (MF.need()) return;
    var holder = h('div'); v.appendChild(holder); holder.appendChild(MF.loading());
    api('/api/me').then(function (r) {
      MF.clear(holder); var m = r && r.me, x = (m && m.hunter) || {};
      holder.appendChild(h('div', { class: 'cols2' }, win('Resources', [row('Gold', NF.format(m.coins)), row('Mana stones', (x.cur && x.cur.stones) || 0), row('Gate tokens', (x.cur && x.cur.tokens) || 0), row('Crystals', (x.cur && x.cur.crystals) || 0)].concat(Object.keys(x.minerals || {}).map(function (k) { return row(k, x.minerals[k]); }))),
        win('Weapons', [row('Equipped', x.weapon || 'none')].concat((x.weapons || []).map(function (w) { return row(typeof w === 'string' ? w : (w.name || w.id), 'owned'); })))));
      holder.appendChild(h('p', { class: 'small muted', text: 'Sell minerals with .sell, forge weapons with .forge, equip with .equipweapon.' }));
    });
  });

  // ---------------------------------------------------------------- Home
  var CHARS = [{"n": "Sung Jinwoo", "s": "sung-jinwoo", "r": "mythic", "t": "Hunter \u00b7 the Shadow Monarch"}, {"n": "Shadow Monarch", "s": "shadow-monarch", "r": "mythic", "t": "Monarch of Shadows"}, {"n": "Cha Hae-In", "s": "cha-hae-in", "r": "epic", "t": "S-Rank Hunter"}, {"n": "Baek Yoonho", "s": "baek-yoonho", "r": "epic", "t": "White Tiger Guild"}, {"n": "Go Gunhee", "s": "go-gunhee", "r": "legendary", "t": "Hunters Association chairman"}, {"n": "Thomas Andre", "s": "thomas-andre", "r": "legendary", "t": "National-level Hunter"}, {"n": "Goto Ryuji", "s": "goto-ryuji", "r": "epic", "t": "Japan's S-Rank"}, {"n": "Liu Zhigang", "s": "liu-zhigang", "r": "epic", "t": "China's S-Rank"}, {"n": "Christopher Reed", "s": "christopher-reed", "r": "epic", "t": "America's S-Rank"}, {"n": "Lennart Niermann", "s": "lennart-niermann", "r": "rare", "t": "Germany's S-Rank"}, {"n": "Woo Jinchul", "s": "woo-jinchul", "r": "rare", "t": "Tanker hunter"}, {"n": "Choi Jong-In", "s": "choi-jong-in", "r": "epic", "t": "Hunter guild master"}, {"n": "Park Heejin", "s": "park-heejin", "r": "rare", "t": "Healer"}, {"n": "Sung Jinah", "s": "sung-jinah", "r": "uncommon", "t": "Jinwoo's sister"}, {"n": "Esil Radiru", "s": "esil-radiru", "r": "epic", "t": "Elf of the Shadow army"}, {"n": "Yoo Jinho", "s": "yoo-jinho", "r": "uncommon", "t": "Jinwoo's friend"}, {"n": "Kim Chul", "s": "kim-chul", "r": "uncommon", "t": "Hunter"}, {"n": "Igris", "s": "igris", "r": "legendary", "t": "Shadow knight"}, {"n": "Beru", "s": "beru", "r": "legendary", "t": "Shadow ant king"}, {"n": "Tank", "s": "tank", "r": "epic", "t": "Shadow bear"}, {"n": "Iron", "s": "iron", "r": "epic", "t": "Shadow knight"}, {"n": "Tusk", "s": "tusk", "r": "epic", "t": "Shadow orc"}, {"n": "Kaisel", "s": "kaisel", "r": "legendary", "t": "Shadow wyvern"}, {"n": "Greed", "s": "greed", "r": "rare", "t": "Shadow knight"}, {"n": "Fangs", "s": "fangs", "r": "rare", "t": "Shadow wolf"}, {"n": "Jima", "s": "jima", "r": "rare", "t": "Shadow wolf"}, {"n": "Kaibel", "s": "kaibel", "r": "rare", "t": "Shadow mage"}, {"n": "Bellion", "s": "bellion", "r": "mythic", "t": "Grand Marshal of the Shadows"}, {"n": "Kamish", "s": "kamish", "r": "legendary", "t": "The Calamity dragon"}, {"n": "Vulcan", "s": "vulcan", "r": "rare", "t": "Fire wyvern"}, {"n": "Dragon Monarch", "s": "dragon-monarch", "r": "mythic", "t": "Monarch of Destruction"}, {"n": "Beast Monarch", "s": "beast-monarch", "r": "legendary", "t": "Monarch of the Beasts"}, {"n": "Frost Monarch", "s": "frost-monarch", "r": "legendary", "t": "Monarch of Frost"}, {"n": "Insect Monarch", "s": "insect-monarch", "r": "legendary", "t": "Queen of the Insects"}, {"n": "Iron Body Monarch", "s": "iron-body-monarch", "r": "legendary", "t": "Monarch of the Iron Body"}, {"n": "White Flames Monarch", "s": "white-flames-monarch", "r": "legendary", "t": "Monarch of White Flames"}];
  reg('characters', function () {
    var v = view(); v.appendChild(MF.head('Hunter database', 'Search the roster, filter by rarity, and open each character card.'));
    var tools = h('div', { class: 'roster-tools' }), search = h('input', { type: 'search', placeholder: 'Search hunters, shadows, monarchs…', 'aria-label': 'Search character roster' });
    var tabs = h('div', { class: 'chips' }), grid = h('div', { class: 'chargrid' }), count = h('p', { class: 'muted small' }), cur = 'all';
    tools.appendChild(search); v.appendChild(tools);
    function draw() {
      MF.clear(grid); var q = search.value.trim().toLowerCase();
      var list = CHARS.filter(function (c) { return (cur === 'all' || c.r === cur) && (!q || (c.n + ' ' + c.t + ' ' + c.r).toLowerCase().indexOf(q) >= 0); });
      count.textContent = list.length + ' entries';
      list.forEach(function (c) {
        var initials = c.n.split(/\s+/).slice(0,2).map(function (x) { return x.charAt(0); }).join('').toUpperCase();
        var card = h('article', { class: 'chara r-' + c.r }, h('div', { class: 'roster-mark', 'aria-hidden': 'true', text: initials }),
          h('span', { class: 'rar', text: c.r.toUpperCase() }), h('b', { text: c.n }), h('small', { text: c.t }),
          h('a', { class: 'cardlink', href: '/cardimg/' + c.s + '.jpg', target: '_blank', rel: 'noopener', text: 'View card ↗' }));
        grid.appendChild(card);
      });
      if (!list.length) grid.appendChild(MF.empty('No roster entries match that search.'));
    }
    ['all', 'mythic', 'legendary', 'epic', 'rare', 'uncommon'].forEach(function (k) { tabs.appendChild(h('button', { class: 'chip', type: 'button', text: k === 'all' ? 'All ranks' : k, 'aria-pressed': String(cur === k), onclick: function () { cur = k; Array.prototype.forEach.call(tabs.children, function (b) { b.setAttribute('aria-pressed', 'false'); }); this.setAttribute('aria-pressed', 'true'); draw(); } })); });
    search.addEventListener('input', draw); v.appendChild(tabs); v.appendChild(count); v.appendChild(grid); draw();
  });

  reg('home', function () {
    var v = view(), m = state.me;
    var tb = h('div', { class: 'titleblock' }, h('div', { class: 'kicker', text: 'Solo Leveling · The System' }), h('h1', { class: 'glitch', 'data-text': 'ARCHITECT', text: 'ARCHITECT' }),
      h('p', { class: 'sub', text: m ? 'Welcome back, Hunter.' : 'Awaken as a Hunter. Clear the gates. Level up alone, or rule as a Monarch.' }));
    v.appendChild(tb);
    var top = h('div', { class: 'cols2' }), left = h('div'), right = h('div'); top.appendChild(left); top.appendChild(right); v.appendChild(top);
    if (m) {
      var x = m.hunter || {};
      left.appendChild(win('Player status', [
        h('div', { class: 'player' }, MF.avatar(m.pfp, m.name), h('div', {}, h('div', { class: 'nm', text: m.name }), h('div', { class: 'ttl' }, badge(x.rank), h('span', { text: (x.race || '') + ' ' + (x.cls || '') })))),
        h('div', { class: 'lvl' }, h('small', { text: 'LEVEL' }), h('b', { text: String(m.level) })),
        barline('XP', NF.format(m.xp) + ' / ' + NF.format(m.xpNeeded), m.xp, m.xpNeeded),
        h('div', { class: 'statgrid' }, MF.stat('STR', x.str), MF.stat('AGI', x.agi), MF.stat('INT', x.int), MF.stat('VIT', x.vit), MF.stat('DEF', x.def), MF.stat('SENSE', x.sense)),
        row('Gold', NF.format(m.coins)), row('Combat power', NF.format(x.power || 0)), row('Ranked', '#' + NF.format(m.rank) + ' of ' + NF.format(m.players)),
        h('div', { class: 'actions' }, h('a', { class: 'btn', href: '#/awakening', text: 'Status window' }), h('a', { class: 'btn quiet', href: '#/gates', text: 'Dungeon breaks' }))]));
    } else {
      left.appendChild(h('div', { class: 'sysnote' }, h('b', { text: 'NOTIFICATION' }), 'You have acquired the qualifications to be a Player. Will you accept?'));
      left.appendChild(h('section', { class: 'win' }, h('h2', { class: 'win-title', text: 'Sign in' }), MF.authBox ? MF.authBox() : h('a', { class: 'btn', href: '#/login', text: 'Sign in' })));
    }
    var gates = h('section', { class: 'win' }, h('h2', { class: 'win-title', text: 'Dungeon breaks' })); right.appendChild(gates); gatesInto(gates, 4);
    var feats = [['awakening', 'Status Window', 'Your stats, rank and inventory.'], ['gates', 'Dungeon Breaks', 'Gates that open at random.'], ['association', 'Association', 'National boards and Greatest Hunters.'], ['knights', 'Monarchs', 'The eighteen seats of power.'], ['guilds', 'Guilds', 'Found a guild and go to war.'], ['leaderboards', 'Leaderboards', 'Who is the strongest.']];
    var fg = h('div', { class: 'grid g3' }); feats.forEach(function (f) { fg.appendChild(h('a', { class: 'feat', href: '#/' + f[0] }, h('b', { text: f[1] }), h('span', { text: f[2] }))); });
    v.appendChild(h('section', { class: 'section' }, h('header', {}, h('h2', { text: 'The System' })), fg));
    var tp = h('section', { class: 'section' }, h('header', {}, h('h2', { text: 'Top hunters' })), MF.loading()); v.appendChild(tp);
    api('/api/leaderboard?by=level').then(function (r) { var holder = h('div'); tp.replaceChild(holder, tp.lastChild); MF.lbList((r.list || []).slice(0, 5), 'level', holder); tp.appendChild(h('p', { class: 'small' }, h('a', { href: '#/leaderboards', text: 'Full leaderboards' }))); });
    v.appendChild(h('p', { class: 'small muted' }, 'Official community: ', h('a', { href: MF.GROUP, target: '_blank', rel: 'noopener noreferrer', text: MF.GROUP })));
  });

  addNav(); pageAnim(); particles(); splash();
})();
