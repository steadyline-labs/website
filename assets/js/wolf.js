/* The lab pup: lives in its card window, sometimes walks out, wanders along the lane under the cards, goes back in. */
(function () {
  'use strict';
  var win = document.getElementById('dev-4-anim'), lane = document.getElementById('wolf-lane');
  if (!win || !lane || !window.requestAnimationFrame) return;
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)');
  if (rm && rm.matches) return;

  var sky = document.createElement('img');
  sky.src = '/assets/apps/dev-4-sky.png?v=20261216a'; sky.alt = ''; sky.width = 44; sky.height = 44;
  sky.setAttribute('aria-hidden', 'true');
  sky.style.cssText = 'position:absolute;left:0;top:0;width:44px;height:44px;border-radius:10px;opacity:0;transition:opacity .25s;pointer-events:none';
  var wrap = win.parentNode; wrap.style.position = 'relative';
  var slot = document.createElement('span');
  slot.style.cssText = 'position:relative;display:block;width:44px;height:44px;flex:none';
  wrap.insertBefore(slot, win); slot.appendChild(win); slot.appendChild(sky);

  var el;
  function mk() {
    var n = document.createElement('img');
    n.alt = ''; n.setAttribute('aria-hidden', 'true'); n.decoding = 'async';
    n.className = 'wolf-sprite'; n.style.cursor = 'pointer';
    n.addEventListener('pointerenter', poke); n.addEventListener('pointerdown', poke);
    lane.appendChild(n); return n;
  }

  var WALK = '/assets/apps/wolf-walk.webp?v=20261216a', IDLE = '/assets/apps/wolf-idle.webp?v=20261216a';
  var NW = 326 / 220, NI = 265 / 224, IRATIO = 1.055;
  var SIT = ['/assets/apps/wolf-sit3d.webp?v=20261216b'], SITW = [308 / 237], SRATIO = 237 / 220; // sit take is cut from the walk/idle video look, same px-per-video-px as walk; faces right, mirrored by dir
  var sitK = 0, sitLeg = 0, sitN = 0, cd = 0, pre = false;
  var small = false, H = 100, SPEED = 70, st = 'home', t = 0, x = 0, dir = 1, y = 0, sc = 1, img = '', leg = 0, legs = 3;
  var hop = null, last = 0, running = false, timer = 0;

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function measure() {
    small = window.innerWidth <= 600;
    H = small ? 70 : 100; SPEED = small ? 42 : rnd(62, 78);
    lane.style.height = (small ? 84 : 112) + 'px';
  }
  function laneRect() { return lane.getBoundingClientRect(); }
  function simple() { // text sits below the window (narrow layout): no arc across the card
    var tx = document.querySelector('.lab-text'); if (!tx) return true;
    return small || tx.getBoundingClientRect().top > win.getBoundingClientRect().bottom - 6;
  }
  function setImg(s) { if (img !== s) { img = s; el.src = s; } }
  function fadeSwap(s) { // short crossfade between sprites (a fresh element restarts the animated webp from its first frame)
    var old = el; if (old) { old.style.pointerEvents = 'none'; old.style.transition = 'opacity .18s'; old.style.opacity = '0'; setTimeout(function () { if (old.parentNode) old.parentNode.removeChild(old); }, 300); }
    el = mk(); el.style.transition = 'opacity .18s'; img = s; el.src = s; place();
    var n = el; requestAnimationFrame(function () { n.style.opacity = '1'; n.style.pointerEvents = 'auto'; });
  }
  function isSit() { return st === 'sit'; }
  function wh(s) { return s === IDLE ? H * IRATIO : (isSit() ? H * SRATIO : H); }
  function place() {
    var h = wh(img), w = isSit() ? h * SITW[sitK] : (img === IDLE ? h * NI : h * NW);
    var gy = lane.clientHeight - h - 2;
    el.style.width = w + 'px'; el.style.height = h + 'px';
    var flip = dir < 0 ? ' scaleX(-1)' : '';
    el.style.transform = 'translate3d(' + (x - w / 2) + 'px,' + (gy + y) + 'px,0)' + flip + (sc !== 1 ? ' scale(' + sc + ')' : '');
    el.style.transformOrigin = '50% 100%';
  }
  function winPoint() {
    var L = laneRect(), W = win.getBoundingClientRect();
    return { x: W.left + W.width / 2 - L.left, y: (W.bottom - L.top) - (lane.clientHeight - wh(WALK) - 2) - wh(WALK) };
  }
  function show(v) { el.style.opacity = v ? '1' : '0'; el.style.pointerEvents = v ? 'auto' : 'none'; }
  function away(on) { sky.style.opacity = on ? '1' : '0'; }
  function edge(side) { var L = laneRect(); return side < 0 ? -L.left - H * 1.6 : window.innerWidth - L.left + H * 1.6; }

  function goHome() { st = 'home'; show(false); away(false); t = rnd(18, 32); }
  function leave() {
    measure(); dir = 1; setImg(WALK); legs = small ? 2 : 3;
    sitLeg = Math.random() < .34 ? 1 + Math.floor(Math.random() * legs) : 0; // about 1 in 3 outings includes a sit
    if (!pre) { pre = true; for (var i = 0; i < SIT.length; i++) new Image().src = SIT[i]; }
    var p = winPoint(); away(true);
    if (simple()) { x = Math.max(H * .6, p.x); y = 0; sc = 1; hop = null; st = 'walk'; t = rnd(3, 6); show(true); }
    else { hop = { x0: p.x, y0: p.y, x1: p.x + rnd(60, 110), k: 0 }; x = p.x; y = p.y; sc = .45; st = 'hopout'; show(true); }
    place();
  }
  function nextAct() {
    var r = Math.random();
    if (leg >= legs) { st = 'toHome'; return; }
    leg++;
    if (leg === sitLeg) { startSit(); return; }
    if (r < .42) { st = 'idle'; t = rnd(2.2, 3.6); setImg(IDLE); }
    else if (r < .7) { dir = -dir; st = 'walk'; t = rnd(3, 6); setImg(WALK); }
    else if (r < .85 && !small) { st = 'exit'; setImg(WALK); }
    else { st = 'walk'; t = rnd(3, 6); setImg(WALK); }
  }
  function startSit() { // sits, looks at us, blep or head tilt, then carries on
    sitK = Math.floor(Math.random() * SIT.length); sitN++; sitLeg = 0;
    st = 'sit'; t = 5.4; fadeSwap(SIT[sitK]); // sits down facing the way it was walking, body to that side, head turns to us
  }
  function poke() { if ((st === 'walk' || st === 'idle') && cd <= 0) startSit(); }
  function step(dt) {
    var p; if (cd > 0) cd -= dt;
    if (st === 'sit') { t -= dt; if (t <= 0) { cd = 6; st = 'walk'; t = rnd(3, 6); fadeSwap(WALK); } else place(); return; }
    if (st === 'home') { t -= dt; if (t <= 0) { leg = 0; leave(); } return; }
    if (st === 'hopout') {
      hop.k += dt / .75; var k = Math.min(1, hop.k);
      x = hop.x0 + (hop.x1 - hop.x0) * k; sc = .45 + .55 * k;
      y = hop.y0 * (1 - k) - Math.sin(Math.PI * k) * 26;
      if (k >= 1) { y = 0; sc = 1; st = 'walk'; t = rnd(3, 6); dir = 1; }
      place(); return;
    }
    if (st === 'walk') {
      x += dir * SPEED * dt; t -= dt;
      var L = laneRect(), min = -L.left + H * .6, max = window.innerWidth - L.left - H * .6;
      if (x < min) { x = min; dir = 1; } else if (x > max) { x = max; dir = -1; }
      if (t <= 0) nextAct();
      place(); return;
    }
    if (st === 'idle') { t -= dt; place(); if (t <= 0) { st = 'walk'; setImg(WALK); t = rnd(3, 6); if (Math.random() < .6) dir = -dir; } return; }
    if (st === 'exit') {
      var tgt = edge(dir > 0 ? 1 : -1); x += dir * SPEED * dt; place();
      if ((dir > 0 && x >= tgt) || (dir < 0 && x <= tgt)) { show(false); st = 'gone'; t = rnd(5, 10); }
      return;
    }
    if (st === 'gone') { t -= dt; if (t <= 0) { dir = Math.random() < .5 ? 1 : -1; x = edge(-dir); show(true); setImg(WALK); st = 'walk'; t = rnd(3, 6); place(); } return; }
    if (st === 'toHome') {
      p = winPoint(); var dx = p.x - x;
      if (Math.abs(dx) < 4) { x = p.x; if (simple()) { st = 'popin'; t = .35; show(false); } else { hop = { x0: x, y0: p.y, k: 0 }; st = 'hopin'; } place(); return; }
      dir = dx > 0 ? 1 : -1; x += dir * Math.min(Math.abs(dx), SPEED * dt); place(); return;
    }
    if (st === 'popin') { t -= dt; if (t <= 0) goHome(); return; }
    if (st === 'hopin') {
      hop.k += dt / .75; var k2 = Math.min(1, hop.k); p = winPoint();
      x = hop.x0 + (p.x - hop.x0) * k2; sc = 1 - .55 * k2;
      y = p.y * k2 - Math.sin(Math.PI * k2) * 26;
      place(); if (k2 >= 1) { y = 0; sc = 1; goHome(); }
    }
  }
  function loop(ts) {
    if (!running) return;
    var dt = last ? Math.min(.1, (ts - last) / 1000) : 0; last = ts;
    step(dt); requestAnimationFrame(loop);
  }
  function start() { if (running || document.hidden) return; running = true; last = 0; requestAnimationFrame(loop); }
  function stop() { running = false; }
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); else start(); });
  window.addEventListener('resize', function () { var s = window.innerWidth <= 600; if (s !== small) { measure(); if (st !== 'home') { hop = null; goHome(); } } });
  function still() { stop(); show(false); away(false); st = 'home'; }
  if (rm && rm.addEventListener) rm.addEventListener('change', function (e) { if (e.matches) still(); else { goHome(); t = 4; start(); } });

  el = mk(); measure(); show(false); goHome(); t = rnd(4, 6); start();
  window.__wolf = function (go) { if (go === 'sit') { cd = 0; if (st === 'walk' || st === 'idle') startSit(); } return { st: st, x: x, k: sitK }; };
})();
