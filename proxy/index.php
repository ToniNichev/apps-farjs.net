<?php
require_once('CurlWrapper.php');
require_once ('debugProxy.php');

if(array_key_exists('farjs_url', $_POST) && isset($_POST['farjs_token']) ) {

	$url = $_POST['farjs_url'];

	// validate the token
	$token = $_POST['farjs_token'];
	$token_parts = explode('_', $token);
	$token_value = $token_parts[0];
	$token_time  = $token_parts[1];
	if($token_time + 60 > time()) {
		$new_token = md5('akslgfawer' . $token_time . '11384');
		if($new_token != $token_value)
			header('Location: http://farjs.net/proxy?farjs_msg=Invalid token!');	
	}
	else {
		header('Location: http://farjs.net/proxy?farjs_msg=Token expired!');
	}

	$params = array();
	foreach($_GET as $key => $val) {
		if($key != 'farjs_url' && $key !='farjs_token' && $key !='farjs_msg')
			$params[] = '&' . $key .'=' . $val;
	}

	$all_params = implode('', $params); 
	$url = $url . $all_params;

	$proxy = new debugProxy();
	$proxy->proxyTheRequest($url);

}
else {
	$token = md5('akslgfawer' . time() . '11384') . '_' . time();
?>
<!DOCTYPE html>
<html lang="en">
<head>
<meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
<meta name="viewport" content="width=device-width, user-scalable=no, initial-scale=1" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black" />
<meta name="description" content="FarJS Debug Proxy lets you start remote mobile debugging quickly by loading a target URL and pairing it with the desktop console.">
<meta name="keywords" content="FarJS proxy, mobile debug proxy, remote debugging proxy, JavaScript debugging mobile">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1">
<meta name="author" content="FarJS">
<meta name="theme-color" content="#181825">
<link rel="canonical" href="https://farjs.net/proxy/">

<meta property="og:type" content="website">
<meta property="og:site_name" content="FarJS">
<meta property="og:title" content="FarJS — Quick Start Debug Proxy">
<meta property="og:description" content="Load a mobile page through FarJS Debug Proxy and connect it to the FarJS console in seconds.">
<meta property="og:url" content="https://farjs.net/proxy/">
<meta property="og:locale" content="en_US">

<meta name="twitter:card" content="summary">
<meta name="twitter:title" content="FarJS — Quick Start Debug Proxy">
<meta name="twitter:description" content="Fast setup for remote JavaScript, HTML, and CSS debugging on mobile devices.">

<title>FarJS — Quick Start Debug Proxy</title>
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "name": "FarJS Debug Proxy",
  "url": "https://farjs.net/proxy/",
  "description": "Quick-start proxy page for connecting mobile websites to the FarJS remote debugger.",
  "isPartOf": {
    "@type": "SoftwareApplication",
    "name": "FarJS",
    "url": "https://farjs.net/"
  }
}
</script>

<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link href="../main.css?v=8" rel="stylesheet" />
<script>
(function(){
  var t = localStorage.getItem('sdt_theme') || 'dark';
  if (t !== 'dark') document.documentElement.setAttribute('data-theme', t);
})();
</script>

<style>
/* ── Proxy-page overrides ──────────────────────────────────────────── */

.proxy-card {
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  padding: 40px 36px;
  box-shadow: 0 24px 80px rgba(0,0,0,0.45);
  animation: fadeUp 0.5s 0.2s ease both;
}

.proxy-card__icon {
  width: 56px;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, rgba(99,102,241,0.15), rgba(168,85,247,0.12));
  border: 1px solid rgba(99,102,241,0.22);
  border-radius: 18px;
  margin: 0 auto 20px;
  color: #a78bfa;
}
.proxy-card__icon svg { width: 26px; height: 26px; }

.proxy-card__title {
  font-family: var(--font-display);
  font-size: 1.6rem;
  font-weight: 800;
  letter-spacing: -0.03em;
  color: var(--color-text);
  text-align: center;
  margin-bottom: 8px;
}

.proxy-card__subtitle {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  text-align: center;
  margin-bottom: 32px;
  line-height: 1.6;
}

/* ── URL Input Row ─────────────────────────────────────────────────── */
.url-row {
  display: flex;
  gap: 10px;
  margin-bottom: 28px;
}

.url-input {
  flex: 1;
  height: 46px;
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  padding: 0 16px;
  outline: none;
  transition: border-color 0.22s ease, box-shadow 0.22s ease;
  min-width: 0;
}
.url-input::placeholder { color: var(--color-text-faint); }
.url-input:focus {
  border-color: rgba(99,102,241,0.5);
  box-shadow: 0 0 0 3px rgba(99,102,241,0.1);
}

.go-btn {
  height: 46px;
  padding: 0 24px;
  font-size: 0.9rem;
  font-weight: 600;
  font-family: var(--font-sans);
  color: #fff;
  background: linear-gradient(135deg, var(--color-primary), var(--color-accent));
  border: none;
  border-radius: var(--radius-md);
  cursor: pointer;
  white-space: nowrap;
  box-shadow: 0 4px 20px rgba(99,102,241,0.35), inset 0 1px 0 rgba(255,255,255,0.12);
  transition: transform 0.18s ease, box-shadow 0.18s ease, opacity 0.18s ease;
}
.go-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 28px rgba(99,102,241,0.5), inset 0 1px 0 rgba(255,255,255,0.12);
  opacity: 0.95;
}
.go-btn:active { transform: translateY(0); }

/* ── Steps ─────────────────────────────────────────────────────────── */
.steps {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.step {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.step__num {
  width: 26px;
  height: 26px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.75rem;
  font-weight: 700;
  color: #a5b4fc;
  background: rgba(99,102,241,0.12);
  border: 1px solid rgba(99,102,241,0.2);
  border-radius: 50%;
  margin-top: 1px;
}

.step__text {
  font-size: 0.875rem;
  color: var(--color-text-muted);
  line-height: 1.55;
}

.step__text code {
  font-family: var(--font-mono);
  font-size: 0.78rem;
  color: #c4b5fd;
  background: rgba(99,102,241,0.1);
  border: 1px solid rgba(99,102,241,0.15);
  border-radius: 5px;
  padding: 1px 6px;
}

.step__text strong {
  color: var(--color-text);
  font-weight: 500;
}

/* ── Error/Message banner ──────────────────────────────────────────── */
.msg-banner {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: rgba(239,68,68,0.08);
  border: 1px solid rgba(239,68,68,0.2);
  border-radius: var(--radius-md);
  color: #fca5a5;
  font-size: 0.875rem;
  margin-bottom: 20px;
}
.msg-banner svg { width: 16px; height: 16px; flex-shrink: 0; }

/* ── Console link ──────────────────────────────────────────────────── */
.console-hint {
  margin-top: 28px;
  padding-top: 24px;
  border-top: 1px solid var(--color-border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.console-hint__text {
  font-size: 0.8125rem;
  color: var(--color-text-muted);
  line-height: 1.5;
}
.console-hint__text strong { color: var(--color-text); font-weight: 500; }

.console-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #a5b4fc;
  background: rgba(99,102,241,0.1);
  border: 1px solid rgba(99,102,241,0.2);
  border-radius: 100px;
  padding: 8px 16px;
  white-space: nowrap;
  transition: background 0.2s ease, border-color 0.2s ease, color 0.2s ease;
}
.console-link svg { width: 14px; height: 14px; }
.console-link:hover {
  background: rgba(99,102,241,0.18);
  border-color: rgba(99,102,241,0.35);
  color: #c4b5fd;
  text-decoration: none;
}

@media (max-width: 600px) {
  .proxy-card { padding: 28px 20px; }
  .url-row { flex-direction: column; }
  .go-btn { width: 100%; height: 44px; }
  .console-hint { flex-direction: column; align-items: flex-start; gap: 10px; }
}
</style>
<link href="../shared/sdt-palettes.css?v=1" rel="stylesheet" />
<link href="../shared/sdt-chrome.css?v=1" rel="stylesheet" />
<link href="../shared/sdt-site.css?v=3" rel="stylesheet" />
</head>

<body>

  <div id="top">
    <a href="/" class="sdt_brand" title="FarJS Home">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
      <span>FarJS</span>
    </a>
    <span class="sdt_nav_sep" aria-hidden="true"></span>
    <nav class="tool_nav">
      <a href="/" class="tool_nav_item">Home</a>
      <a href="/proxy/" class="tool_nav_item active">Quick Start</a>
      <a href="/bookmarklets/" class="tool_nav_item">Bookmarklet</a>
      <a href="/console/" class="tool_nav_item">Console</a>
      <a href="/console/?tab=about" class="tool_nav_item">Docs</a>
    </nav>
    <a href="https://swissdev.tools/" class="sdt_home_link" title="More developer tools on SwissDev.tools">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>
      <span>SwissDev.tools</span>
    </a>
  </div>


  <script>
    (function(i,s,o,g,r,a,m){i['GoogleAnalyticsObject']=r;i[r]=i[r]||function(){
    (i[r].q=i[r].q||[]).push(arguments)},i[r].l=1*new Date();a=s.createElement(o),
    m=s.getElementsByTagName(o)[0];a.async=1;a.src=g;m.parentNode.insertBefore(a,m)
    })(window,document,'script','//www.google-analytics.com/analytics.js','ga');
    ga('create', 'UA-50394681-1', 'farjs.net');
    ga('send', 'pageview');
  </script>

  <!-- Ambient orbs (inherited from main layout) -->
  <div class="orb orb--purple" aria-hidden="true"></div>
  <div class="orb orb--blue" aria-hidden="true"></div>

  <a class="help-link" href="//farjs.net/console/?tab=about" title="Documentation & Help">
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
    <span>Docs</span>
  </a>

  <div class="page-wrapper">

    <header class="hero" style="padding-bottom: 32px;">
      <a class="logo-mark" href="//farjs.net" style="text-decoration:none;">
        <div class="logo-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
        </div>
        <div class="logo-text-group">
          <span class="logo-name">FarJS</span>
          <span class="logo-version">Quick Start</span>
        </div>
      </a>
    </header>

    <main class="main-content">

      <div class="proxy-card">

        <div class="proxy-card__icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
            <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/>
          </svg>
        </div>

        <h1 class="proxy-card__title">Debug Proxy</h1>
        <p class="proxy-card__subtitle">
          Open this page on your <strong>mobile device</strong>, enter the URL you want to debug, and follow the steps below.
        </p>

        <?php if(isset($_GET['farjs_msg'])): ?>
        <div class="msg-banner">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <?php echo htmlspecialchars($_GET['farjs_msg']); ?>
        </div>
        <?php endif; ?>

        <form method="POST" action="." id="fr">
          <input type="hidden" name="farjs_token" value="<?php echo $token ?>">
          <div class="url-row">
            <input
              type="url"
              class="url-input"
              name="farjs_url"
              id="url"
              placeholder="https://example.com"
              autocomplete="off"
              autocorrect="off"
              autocapitalize="none"
              spellcheck="false"
            >
            <button type="submit" class="go-btn">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width:15px;height:15px;display:inline-block;vertical-align:middle;margin-right:6px;"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
              Start Debugging
            </button>
          </div>
        </form>

        <div class="steps">
          <div class="step">
            <span class="step__num">1</span>
            <span class="step__text">Enter the <strong>URL</strong> of the site you want to debug and tap <strong>Start Debugging</strong>.</span>
          </div>
          <div class="step">
            <span class="step__num">2</span>
            <span class="step__text">When prompted, choose a <strong>passphrase</strong> — for example <code>15775421s2f</code>.</span>
          </div>
          <div class="step">
            <span class="step__num">3</span>
            <span class="step__text">On your <strong>desktop</strong>, open <a href="//farjs.net/console">farjs.net/console</a> and enter the <strong>same passphrase</strong> to pair.</span>
          </div>
        </div>

        <div class="console-hint">
          <p class="console-hint__text">
            Ready to inspect? Open the <strong>debugging console</strong> on your desktop.
          </p>
          <a href="//farjs.net/console" class="console-link">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4 17 10 11 4 5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>
            Open Console
          </a>
        </div>

      </div>

    </main>

  </div>


  <div id="bottom">
    <a href="/" class="brand">FarJS</a>
    <span class="footer_sep">&mdash;</span>
    <a href="https://swissdev.tools/" class="footer_link">SwissDev.tools</a>
    <span class="footer_sep">&middot;</span>
    <a href="https://toni-develops.com" target="_blank" rel="noopener" class="footer_link">toni-develops.com</a>
    <div class="theme_switcher">
      <button class="theme_btn" data-theme="dark" title="Dark theme"></button>
      <button class="theme_btn" data-theme="terminal" title="Terminal theme"></button>
      <button class="theme_btn" data-theme="light" title="Light theme"></button>
      <button class="theme_btn" data-theme="nord" title="Nord theme"></button>
      <button class="theme_btn" data-theme="gruvbox" title="Gruvbox theme"></button>
      <button class="theme_btn" data-theme="synthwave" title="Synthwave theme"></button>
      <button class="theme_btn" data-theme="slate" title="Slate theme"></button>
      <button class="theme_btn" data-theme="solarized-light" title="Solarized Light theme"></button>
      <button class="theme_btn" data-theme="github-light" title="GitHub Light theme"></button>
      <button class="theme_btn" data-theme="one-light" title="One Light theme"></button>
      <button class="theme_btn" data-theme="high-contrast" title="High Contrast theme"></button>
      <button class="theme_btn" data-theme="paper" title="Paper theme"></button>
    </div>
  </div>

<script src="../shared/sdt-theme-switcher.js?v=1"></script>
</body>
</html>
<?php	
}
?>
