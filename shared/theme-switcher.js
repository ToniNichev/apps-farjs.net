/**
 * FarJS Theme Switcher
 * Injects a 3-dot widget (bottom-right) to switch between Nebula / Ocean / Forest themes.
 * Selected theme is persisted via a cookie (path=/) so it works across all sub-pages.
 */
(function () {
  var COOKIE_NAME = 'farjs_theme';
  var THEMES = [
    { id: 'nebula',  label: 'Nebula',   color: '#6366f1' },
    { id: 'forest',  label: 'Terminal', color: '#33ff57' },
    { id: 'ocean',   label: 'Light',    color: '#2563eb' }
  ];

  /* ── Cookie helpers ─────────────────────────────────────────────── */
  function setCookie(name, value) {
    var expires = new Date();
    expires.setFullYear(expires.getFullYear() + 1);
    document.cookie = name + '=' + value +
      '; expires=' + expires.toUTCString() +
      '; path=/; SameSite=Lax';
  }

  function getCookie(name) {
    var match = document.cookie.match('(?:^|; )' + name + '=([^;]*)');
    return match ? decodeURIComponent(match[1]) : null;
  }

  /* ── Apply theme to <html> ──────────────────────────────────────── */
  function applyTheme(themeId) {
    document.documentElement.setAttribute('data-theme', themeId);
    setCookie(COOKIE_NAME, themeId);
    /* update active dot */
    var dots = document.querySelectorAll('.tsw-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('tsw-dot--active', dots[i].getAttribute('data-theme') === themeId);
    }
  }

  /* ── Apply saved theme immediately (before paint) ──────────────── */
  var saved = getCookie(COOKIE_NAME) || 'nebula';
  document.documentElement.setAttribute('data-theme', saved);

  /* ── Inject widget after DOM is ready ──────────────────────────── */
  function injectWidget() {
    /* CSS */
    var style = document.createElement('style');
    style.textContent = [
      '.tsw {',
      '  position: fixed;',
      '  bottom: 18px;',
      '  right: 18px;',
      '  z-index: 9999;',
      '  display: flex;',
      '  align-items: center;',
      '  gap: 7px;',
      '  background: rgba(17,17,24,0.72);',
      '  backdrop-filter: blur(12px);',
      '  -webkit-backdrop-filter: blur(12px);',
      '  border: 1px solid rgba(255,255,255,0.08);',
      '  border-radius: 100px;',
      '  padding: 7px 10px;',
      '  box-shadow: 0 4px 24px rgba(0,0,0,0.5);',
      '  transition: opacity 0.2s ease;',
      '}',
      '.tsw:hover { opacity: 1 !important; }',
      '.tsw-dot {',
      '  width: 13px;',
      '  height: 13px;',
      '  border-radius: 50%;',
      '  cursor: pointer;',
      '  border: 2px solid transparent;',
      '  box-sizing: border-box;',
      '  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease;',
      '  position: relative;',
      '}',
      '.tsw-dot:hover { transform: scale(1.25); }',
      '.tsw-dot--active {',
      '  border-color: rgba(255,255,255,0.85);',
      '  box-shadow: 0 0 0 2px rgba(255,255,255,0.15);',
      '  transform: scale(1.15);',
      '}',
      /* tooltip label on hover */
      '.tsw-dot::after {',
      '  content: attr(data-label);',
      '  position: absolute;',
      '  bottom: calc(100% + 8px);',
      '  left: 50%;',
      '  transform: translateX(-50%);',
      '  background: rgba(17,17,24,0.95);',
      '  border: 1px solid rgba(255,255,255,0.1);',
      '  color: #eeeef5;',
      '  font-family: Inter, system-ui, sans-serif;',
      '  font-size: 11px;',
      '  font-weight: 500;',
      '  white-space: nowrap;',
      '  padding: 3px 8px;',
      '  border-radius: 6px;',
      '  pointer-events: none;',
      '  opacity: 0;',
      '  transition: opacity 0.15s ease;',
      '}',
      '.tsw-dot:hover::after { opacity: 1; }',
      /* Light theme: invert the pill */
      '[data-theme="ocean"] .tsw {',
      '  background: rgba(255,255,255,0.88);',
      '  border-color: rgba(37,99,235,0.15);',
      '  box-shadow: 0 4px 24px rgba(37,99,235,0.1);',
      '}',
      '[data-theme="ocean"] .tsw-dot::after {',
      '  background: rgba(255,255,255,0.97);',
      '  border-color: rgba(37,99,235,0.18);',
      '  color: #1e293b;',
      '}',
      /* Terminal theme: bright border */
      '[data-theme="forest"] .tsw {',
      '  background: rgba(3,21,3,0.85);',
      '  border-color: rgba(51,255,87,0.2);',
      '  box-shadow: 0 4px 24px rgba(0,0,0,0.7), 0 0 12px rgba(51,255,87,0.08);',
      '}'
    ].join('\n');
    document.head.appendChild(style);

    /* HTML */
    var widget = document.createElement('div');
    widget.className = 'tsw';
    widget.setAttribute('role', 'group');
    widget.setAttribute('aria-label', 'Theme switcher');

    var currentTheme = document.documentElement.getAttribute('data-theme') || 'nebula';

    for (var i = 0; i < THEMES.length; i++) {
      var t = THEMES[i];
      var dot = document.createElement('button');
      dot.className = 'tsw-dot' + (t.id === currentTheme ? ' tsw-dot--active' : '');
      dot.setAttribute('data-theme', t.id);
      dot.setAttribute('data-label', t.label);
      dot.setAttribute('aria-label', t.label + ' theme');
      dot.style.background = t.color;
      dot.style.cssText += 'background:' + t.color + ';';
      /* reset button styles */
      dot.style.outline = 'none';
      dot.style.appearance = 'none';
      dot.style.WebkitAppearance = 'none';
      dot.style.padding = '0';
      dot.style.margin = '0';
      dot.style.cursor = 'pointer';
      dot.style.width = '13px';
      dot.style.height = '13px';
      dot.style.borderRadius = '50%';
      dot.style.background = t.color;
      dot.style.border = t.id === currentTheme ? '2px solid rgba(255,255,255,0.85)' : '2px solid transparent';
      dot.style.transition = 'transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease';
      dot.style.boxSizing = 'border-box';
      dot.style.position = 'relative';
      dot.style.flexShrink = '0';

      (function (themeId) {
        dot.addEventListener('click', function () { applyTheme(themeId); });
      })(t.id);

      widget.appendChild(dot);
    }

    document.body.appendChild(widget);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', injectWidget);
  } else {
    injectWidget();
  }
})();
