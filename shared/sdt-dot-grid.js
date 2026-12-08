/* farjs.net homepage — dot grid behind the hero, ported from
   swissdev.tools/assets/home-grid.js (the dots only: no handwriting ink),
   so the two homepages feel like the same site.

   A quiet dot grid with a slow ripple; dots near the pointer light up in
   the theme accent and lean away. Same constants as SwissDev's.
     - Only behind the hero; the canvas never takes clicks.
     - Stops drawing when scrolled away or the tab is hidden, and runs at
       ~30fps when the pointer isn't near.
     - prefers-reduced-motion gets one still frame and no loop.
     - Colors come from the live theme tokens and are re-read when the
       theme switcher changes data-theme. */
(function () {
  var hero = document.querySelector('.hero');
  var host = document.body;
  if (!hero || !window.HTMLCanvasElement) return;
  var topBar = document.getElementById('top');

  var style = document.createElement('style');
  // The mask fades the grid out toward the bottom and edges so it reads as
  // texture behind the heading, not a box with a hard border.
  style.textContent =
    'body{position:relative;}' +
    '.sdt_grid_bg{position:absolute;left:0;width:100%;pointer-events:none;z-index:0;' +
    '-webkit-mask-image:radial-gradient(ellipse 95% 100% at 50% 20%,#000 45%,transparent 100%);' +
    'mask-image:radial-gradient(ellipse 95% 100% at 50% 20%,#000 45%,transparent 100%);' +
    'opacity:0;transition:opacity .8s ease;}' +
    '.sdt_grid_bg.on{opacity:1;}';
  document.head.appendChild(style);

  var canvas = document.createElement('canvas');
  canvas.className = 'sdt_grid_bg';
  canvas.setAttribute('aria-hidden', 'true');
  host.insertBefore(canvas, host.firstChild);
  var ctx = canvas.getContext('2d');

  var GAP = 22;          // px between dots
  var REACH = 160;       // pointer influence radius
  var PUSH = 6;          // max px a dot leans away from the pointer
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var W = 0, H = 0, dpr = 1, cols = 0, rows = 0;
  var dotColor = '#888', accent = '#888';
  // Pointer position eases toward the real one so the glow glides rather
  // than snapping.
  var px = -9999, py = -9999, tx = -9999, ty = -9999, near = false;
  var visible = true, running = false, last = 0, t0 = performance.now();

  function readColors() {
    var cs = getComputedStyle(document.documentElement);
    dotColor = cs.getPropertyValue('--text-min').trim() || '#888';
    accent = cs.getPropertyValue('--accent').trim() || dotColor;
  }

  function resize() {
    // Start just under the header; cover the hero plus a little below it so
    // the fade has room to finish.
    var top = topBar ? topBar.offsetHeight : 0;
    var heroBottom = hero.getBoundingClientRect().bottom + window.scrollY;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = document.documentElement.clientWidth;
    H = Math.max(0, heroBottom - top + 60);
    canvas.style.top = top + 'px';
    canvas.style.height = H + 'px';
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    cols = Math.ceil(W / GAP) + 1; rows = Math.ceil(H / GAP) + 1;
    draw(performance.now());
  }

  function draw(now) {
    var t = (now - t0) / 1000;
    ctx.clearRect(0, 0, W, H);
    // The ripple's origin drifts slowly around the upper-left area so the
    // pattern never visibly repeats.
    var ox = W * (0.3 + 0.15 * Math.sin(t * 0.07));
    var oy = H * (0.35 + 0.2 * Math.cos(t * 0.05));
    var offX = (W - (cols - 1) * GAP) / 2, offY = 8;
    for (var r = 0; r < rows; r++) {
      for (var c = 0; c < cols; c++) {
        var x = offX + c * GAP, y = offY + r * GAP;
        var dx = x - ox, dy = y - oy;
        var wave = reduced ? 0 : Math.max(0, Math.sin(Math.sqrt(dx * dx + dy * dy) * 0.018 - t * 0.9));
        wave = wave * wave * wave;   // narrow the bright band of the ripple
        var a = 0.5 + 0.45 * wave, size = 1.8 + 0.8 * wave, lit = 0;
        if (near) {
          var mx = x - px, my = y - py, d = Math.sqrt(mx * mx + my * my);
          if (d < REACH) {
            lit = 1 - d / REACH; lit = lit * lit;
            if (d > 0.01) { x += mx / d * PUSH * lit; y += my / d * PUSH * lit; }
            size += 2.2 * lit;
          }
        }
        ctx.globalAlpha = a;
        ctx.fillStyle = dotColor;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
        if (lit > 0.02) {
          ctx.globalAlpha = Math.min(1, lit * 1.3);
          ctx.fillStyle = accent;
          ctx.fillRect(x - size / 2, y - size / 2, size, size);
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    if (!visible || document.hidden) { running = false; return; }
    // Full rate only while the pointer is interacting; the ambient ripple
    // is slow enough that 30fps looks identical and halves the cost.
    if (near || now - last > 32) {
      last = now;
      px += (tx - px) * 0.18; py += (ty - py) * 0.18;
      draw(now);
    }
    requestAnimationFrame(frame);
  }

  function start() {
    if (reduced || running || !visible || document.hidden) return;
    running = true; requestAnimationFrame(frame);
  }

  host.addEventListener('pointermove', function (e) {
    if (e.pointerType === 'touch') return;
    var rect = canvas.getBoundingClientRect();
    var x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (y < 0 || y > H) { near = false; return; }
    if (!near) { px = x; py = y; }   // first contact: no glide in from afar
    tx = x; ty = y; near = true;
    if (reduced) { px = x; py = y; draw(performance.now()); }
  });
  document.documentElement.addEventListener('pointerleave', function () { near = false; if (reduced) draw(0); });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (entries) {
      visible = entries[0].isIntersecting;
      start();
    }).observe(canvas);
  }
  document.addEventListener('visibilitychange', start);
  window.addEventListener('resize', resize);
  // Theme switches (including hover previews) only flip data-theme on <html>.
  new MutationObserver(function () { readColors(); draw(performance.now()); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });

  readColors();
  resize();
  // Fonts loading can change the hero's height, so size again once they land.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
  requestAnimationFrame(function () { canvas.classList.add('on'); });
  start();
})();
