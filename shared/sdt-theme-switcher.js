/* Copied from swissdev.tools/assets/theme-switcher.js — shares the sdt_theme key and theme names.
   swatches (previously ~20 near-identical inline <script> copies, one per
   page — now one file so a change like hover-preview only needs making
   once). Applies the saved theme's data-theme attribute on load, applies
   a NEW one (and saves it) on click.

   Hover preview: mouseover on a swatch applies its theme live so you can
   see the page re-skin before committing; mouseleave on the whole
   .theme_switcher group (not each button — moving between adjacent
   swatches shouldn't flash back to the committed theme in between)
   reverts to whatever's actually saved. Preview never touches
   localStorage or the .active class — only a real click commits. */
(function () {
  function committedTheme() {
    return localStorage.getItem('sdt_theme') || 'dark';
  }

  function applyTheme(theme) {
    if (theme === 'dark') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', theme);
  }

  var saved = committedTheme();
  applyTheme(saved);

  document.querySelectorAll('.theme_switcher').forEach(function (switcher) {
    var buttons = switcher.querySelectorAll('.theme_btn');

    buttons.forEach(function (btn) {
      if (btn.dataset.theme === saved) btn.classList.add('active');

      btn.addEventListener('mouseover', function () {
        applyTheme(btn.dataset.theme);
      });

      btn.addEventListener('click', function () {
        var theme = btn.dataset.theme;
        applyTheme(theme);
        localStorage.setItem('sdt_theme', theme);
        buttons.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');

      });
    });

    switcher.addEventListener('mouseleave', function () {
      applyTheme(committedTheme());
    });
  });
})();
