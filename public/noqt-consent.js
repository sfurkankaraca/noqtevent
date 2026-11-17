/*! noqt-consent v1 — noqt sitelerinin ortak çerez onayı (KVKK).
 *
 * Kullanım (sayfanın sonunda, tek satır):
 *   <script src="/noqt-consent.js" data-policy="https://noqt.club/cerez-politikasi"
 *           data-meta-pixel="123..." data-google-ads="AW-..." data-ga4="G-..." defer></script>
 *
 * Kurallar:
 * - Zorunlu dışında hiçbir etiket onaydan önce yüklenmez. Çerez kullanan bir etiket tanımlı değilse bant hiç görünmez.
 * - "Reddet" "Kabul et" kadar kolaydır; ayarlarda hiçbir kutu önceden işaretli değildir.
 * - Seçim localStorage + birinci taraf çerezde 180 gün saklanır; politika sürümü değişince yeniden sorulur.
 * - Sayfadaki herhangi bir [data-noqt-consent-open] öğesine tıklayınca ayarlar yeniden açılır ("Çerez ayarları" bağlantısı).
 * API: window.noqtConsent.get() · .open() · .on('marketing', fn) · .track(event, params)  (Pixel'e onay varsa gider)
 */
(function () {
  'use strict';
  if (window.noqtConsent) return;
  var VERSION = 1, KEY = 'noqt_consent', DAYS = 180;
  var me = document.currentScript || document.querySelector('script[src*="noqt-consent"]');
  var cfg = {
    policy: (me && me.dataset.policy) || 'https://noqt.club/cerez-politikasi',
    pixel: (me && me.dataset.metaPixel) || '',
    ads: (me && me.dataset.googleAds) || '',
    ga4: (me && me.dataset.ga4) || '',
    brand: (me && me.dataset.brand) || 'noqt'
  };
  var needs = { analytics: !!cfg.ga4, marketing: !!(cfg.pixel || cfg.ads) };
  var listeners = { analytics: [], marketing: [] };
  var queue = [];

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (v && v.v === VERSION) return v;
    } catch (e) { /* gizli sekme vb. */ }
    var m = document.cookie.match(/(?:^|; )noqt_consent=([^;]+)/);
    if (m) { try { var c = JSON.parse(decodeURIComponent(m[1])); if (c.v === VERSION) return c; } catch (e) {} }
    return null;
  }
  function write(state) {
    state.v = VERSION; state.ts = new Date().toISOString();
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) {}
    var host = location.hostname.split('.').slice(-2).join('.');
    var dom = /^(localhost|\d+\.\d+\.\d+\.\d+)$/.test(location.hostname) ? '' : '; domain=.' + host;
    document.cookie = KEY + '=' + encodeURIComponent(JSON.stringify(state)) + '; max-age=' + DAYS * 86400 + '; path=/; SameSite=Lax' + dom + (location.protocol === 'https:' ? '; Secure' : '');
  }

  /* ---------- etiketler (yalnız onaydan sonra) ---------- */
  var loaded = {};
  function gtagBase() {
    if (loaded.gtag) return; loaded.gtag = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    var s = document.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + (cfg.ads || cfg.ga4);
    document.head.appendChild(s);
    window.gtag('js', new Date());
  }
  function apply(state) {
    if (window.gtag || cfg.ads || cfg.ga4) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
      window.gtag('consent', 'update', {
        analytics_storage: state.analytics ? 'granted' : 'denied',
        ad_storage: state.marketing ? 'granted' : 'denied',
        ad_user_data: state.marketing ? 'granted' : 'denied',
        ad_personalization: state.marketing ? 'granted' : 'denied'
      });
    }
    if (state.analytics && cfg.ga4) { gtagBase(); window.gtag('config', cfg.ga4); }
    if (state.marketing && cfg.ads) { gtagBase(); window.gtag('config', cfg.ads); }
    if (state.marketing && cfg.pixel && !loaded.pixel) {
      loaded.pixel = true;
      /* Meta Pixel resmi yükleyicisi */
      !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
      window.fbq('init', cfg.pixel);
      window.fbq('track', 'PageView');
      queue.splice(0).forEach(function (q) { window.fbq('track', q[0], q[1] || {}, q[2] || {}); });
    }
    ['analytics', 'marketing'].forEach(function (k) { if (state[k]) listeners[k].splice(0).forEach(function (fn) { try { fn(); } catch (e) {} }); });
  }

  /* ---------- arayüz ---------- */
  var css = '.nqc{position:fixed;z-index:2147483000;left:16px;right:16px;bottom:16px;max-width:560px;margin:0 auto;background:#14171F;color:#F4F6FA;border-radius:18px;padding:20px 20px 16px;box-shadow:0 12px 40px rgba(0,0,0,.28);font:14px/1.45 Inter,system-ui,-apple-system,"Segoe UI",sans-serif}' +
    '.nqc h2{font-size:16px;margin:0 0 6px;font-weight:700;color:#fff}.nqc p{margin:0 0 14px;color:#C9CCD3}.nqc a{color:#D6F84C}' +
    '.nqc .b{display:flex;gap:8px;flex-wrap:wrap}.nqc button{flex:1 1 120px;border:0;border-radius:999px;padding:11px 14px;font:600 14px/1 inherit;cursor:pointer;background:#2B2F3A;color:#fff}' +
    '.nqc button.p{background:#D6F84C;color:#14171F}.nqc button.l{flex:0 0 auto;background:transparent;color:#C9CCD3;text-decoration:underline;padding:11px 6px}' +
    '.nqc label{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid #2B2F3A;cursor:pointer}.nqc label:first-of-type{border-top:0}' +
    '.nqc input{margin-top:3px;width:18px;height:18px;accent-color:#D6F84C;flex:none}.nqc small{display:block;color:#9AA0AE}.nqc .cats{margin:0 0 12px}' +
    '.nqc button:focus-visible,.nqc input:focus-visible,.nqc a:focus-visible{outline:2px solid #D6F84C;outline-offset:2px}';
  var el = null;
  function close() { if (el) { el.remove(); el = null; } }
  function decide(state) { write(state); close(); apply(state); }
  function open(detail) {
    close();
    if (!document.getElementById('nqc-css')) { var st = document.createElement('style'); st.id = 'nqc-css'; st.textContent = css; document.head.appendChild(st); }
    var cur = read() || {};
    el = document.createElement('div');
    el.className = 'nqc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Çerez tercihleri'); el.setAttribute('aria-live', 'polite');
    var cats = '';
    if (needs.analytics) cats += '<label><input type="checkbox" name="analytics"' + (cur.analytics ? ' checked' : '') + '><span><b>Analiz</b><small>Sitenin nasıl kullanıldığını ölçmemizi sağlar (Google Analytics).</small></span></label>';
    if (needs.marketing) cats += '<label><input type="checkbox" name="marketing"' + (cur.marketing ? ' checked' : '') + '><span><b>Pazarlama</b><small>Reklamlarımızın sonucunu ölçmemizi ve sana uygun reklam göstermemizi sağlar (' + [cfg.pixel && 'Meta Pixel', cfg.ads && 'Google Ads'].filter(Boolean).join(', ') + ').</small></span></label>';
    el.innerHTML = '<h2>Çerez tercihlerin</h2>' +
      '<p>Siteyi çalıştırmak için gerekli çerezleri kullanıyoruz. Onay verirsen ölçüm ve reklam çerezleri de kullanılır; vermezsen site aynı şekilde çalışır. Ayrıntılar: <a href="' + cfg.policy + '" target="_blank" rel="noopener">Çerez politikası</a>.</p>' +
      (detail ? '<div class="cats"><label><input type="checkbox" checked disabled><span><b>Zorunlu</b><small>Oturum, güvenlik ve dil tercihi. Kapatılamaz.</small></span></label>' + cats + '</div>' : '') +
      '<div class="b">' +
      (detail ? '<button type="button" data-a="save">Seçimi kaydet</button>' : '<button type="button" data-a="reject">Reddet</button>') +
      '<button type="button" class="p" data-a="accept">Kabul et</button>' +
      (detail ? '' : '<button type="button" class="l" data-a="more">Ayarlar</button>') + '</div>';
    el.addEventListener('click', function (e) {
      var a = e.target && e.target.getAttribute && e.target.getAttribute('data-a');
      if (a === 'accept') decide({ analytics: needs.analytics, marketing: needs.marketing });
      else if (a === 'reject') decide({ analytics: false, marketing: false });
      else if (a === 'more') open(true);
      else if (a === 'save') {
        var g = function (n) { var i = el.querySelector('input[name="' + n + '"]'); return !!(i && i.checked); };
        decide({ analytics: g('analytics'), marketing: g('marketing') });
      }
    });
    document.body.appendChild(el);
    var first = el.querySelector('button'); if (first && detail) first.focus();
  }

  /* ---------- başlangıç ---------- */
  if (cfg.ads || cfg.ga4) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
    window.gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500 });
  }
  var state = read();
  var start = function () {
    if (state) apply(state);
    else if (needs.analytics || needs.marketing) open(false);
    document.addEventListener('click', function (e) {
      var t = e.target && e.target.closest && e.target.closest('[data-noqt-consent-open]');
      if (t) { e.preventDefault(); open(true); }
    });
  };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);

  window.noqtConsent = {
    get: function () { return read(); },
    open: function () { open(true); },
    on: function (cat, fn) { var s = read(); if (s && s[cat]) fn(); else listeners[cat].push(fn); },
    /** Meta Pixel olayı; onay yoksa hiçbir şey gönderilmez. eventID sunucu (Conversions API) olayıyla eşleşmek içindir. */
    track: function (name, params, eventID) {
      var s = read();
      if (!(s && s.marketing && cfg.pixel)) return false;
      var opt = eventID ? { eventID: eventID } : {};
      if (window.fbq) window.fbq('track', name, params || {}, opt); else queue.push([name, params, opt]);
      return true;
    }
  };
})();
