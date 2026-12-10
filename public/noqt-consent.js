/*! noqt-consent v1 — noqt sitelerinin ortak çerez onayı (KVKK).
 *
 * Kullanım (sayfanın sonunda, tek satır):
 *   <script src="/noqt-consent.js" data-policy="https://noqt.club/cerez-politikasi"
 *           data-meta-pixel="123..." data-google-ads="AW-..." data-ga4="G-..." defer></script>
 *
 * Kurallar:
 * - Zorunlu dışında hiçbir etiket onaydan önce yüklenmez. Çerez kullanan bir etiket tanımlı değilse bant hiç görünmez.
 * - "Reddet" bant metninde bağlantıdır; ayarlarda hiçbir kutu önceden işaretli değildir.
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
  /* Görünüm: ilk açılışta sayfanın altında tam genişlikte şerit (solda metin, sağda "Çerez ayarları" + "Reddet" + "Kabul et");
     ayarlar açılınca ortalanmış kart. Yazı tipi sitenin kendi yazı tipidir; vurgu rengi data-accent / data-on-accent ile değişir.
     "Reddet" açıklama metninin içinde bağlantıdır (kurucu kararı, 10 Ara 2026; KVKK Çerez Rehberi reddin kabul kadar kolay olmasını bekler). */
  var hex = function (v, d) { return /^#[0-9a-f]{3,8}$/i.test(v || '') ? v : d; };
  var ACC = hex(me && me.dataset.accent, '#D6F84C'), ONACC = hex(me && me.dataset.onAccent, '#14171F');
  var css = '.nqc,.nqc *{box-sizing:border-box}' +
    '.nqc{position:fixed;z-index:2147483000;left:0;right:0;bottom:0;background:#14171F;color:#F4F6FA;border-top:1px solid #2B2F3A;box-shadow:0 -8px 32px rgba(0,0,0,.22);padding:20px 24px calc(20px + env(safe-area-inset-bottom,0px));font-family:inherit;font-size:14px;line-height:1.5;text-align:left}' +
    '.nqc .w{max-width:1200px;margin:0 auto;display:flex;align-items:center;gap:16px 40px}.nqc .t{flex:1 1 auto;min-width:0}' +
    '.nqc h2{font-family:inherit;font-size:18px;line-height:1.3;letter-spacing:0;text-transform:none;margin:0 0 6px;font-weight:700;color:#fff}' +
    '.nqc p{margin:0;max-width:760px;font-size:14px;line-height:1.5;color:#C9CCD3}.nqc a{color:' + ACC + ';text-decoration:underline}' +
    '.nqc .b{display:flex;align-items:center;gap:10px;flex:none}' +
    '.nqc button{font-family:inherit;font-size:15px;font-weight:600;line-height:1;min-width:132px;min-height:46px;padding:0 24px;border:1px solid #6B7180;border-radius:999px;background:transparent;color:#fff;cursor:pointer;white-space:nowrap;text-transform:none;letter-spacing:0}' +
    '.nqc button.p{background:' + ACC + ';border-color:' + ACC + ';color:' + ONACC + '}' +
    '.nqc button.r{display:inline;min-width:0;min-height:0;padding:0;border:0;border-radius:0;font-size:inherit;font-weight:700;line-height:inherit;color:' + ACC + ';text-decoration:underline;white-space:normal}' +
    '.nqc button.l{min-width:0;padding:0 8px;margin-right:8px;border:0;color:' + ACC + ';text-decoration:underline}' +
    '.nqc label{display:flex;gap:10px;align-items:flex-start;padding:10px 0;border-top:1px solid #2B2F3A;cursor:pointer}.nqc label:first-of-type{border-top:0}' +
    '.nqc input{margin-top:3px;width:18px;height:18px;accent-color:' + ACC + ';flex:none}.nqc small{display:block;font-size:13px;color:#9AA0AE}.nqc .cats{margin:14px 0 12px}' +
    '.nqc button:focus-visible,.nqc input:focus-visible,.nqc a:focus-visible{outline:2px solid ' + ACC + ';outline-offset:2px}' +
    '.nqc.d{left:16px;right:16px;bottom:16px;max-width:560px;margin:0 auto;border:1px solid #2B2F3A;border-radius:18px;padding:20px 20px 16px;box-shadow:0 12px 40px rgba(0,0,0,.28)}' +
    '.nqc.d .w{display:block}.nqc.d .b{flex-wrap:wrap}.nqc.d button{flex:1 1 120px;min-width:0}' +
    '@media (max-width:860px){.nqc{padding:18px 16px calc(16px + env(safe-area-inset-bottom,0px))}.nqc .w{flex-direction:column;align-items:stretch}.nqc h2{font-size:16px}' +
    '.nqc .b{flex-wrap:wrap}.nqc .b button{flex:1 1 0;min-width:0}.nqc button.l{order:3;flex:1 0 100%;margin:0;min-height:36px}}';
  var EN = /^en/i.test(document.documentElement.lang || '');
  var L = EN ? {
    dialog: 'Cookie preferences', title: 'Your cookie preferences',
    body: 'We use the cookies needed to run the site. If you agree, we also use measurement and advertising cookies; if not, the site works the same. ', rej: ['If you would rather not, choose ', '. '], det: 'Details: ',
    policy: 'Cookie policy (Turkish)', req: 'Necessary', reqd: 'Session, security and language preference. Cannot be turned off.',
    an: 'Analytics', and: 'Helps us measure how the site is used (Google Analytics).',
    mk: 'Marketing', mkd: 'Helps us measure our ads and show you relevant ones',
    save: 'Save choice', reject: 'Reject', accept: 'Accept', more: 'Cookie settings'
  } : {
    dialog: 'Çerez tercihleri', title: 'Çerez tercihlerin',
    body: 'Siteyi çalıştırmak için gerekli çerezleri kullanıyoruz. Onay verirsen ölçüm ve reklam çerezleri de kullanılır; vermezsen site aynı şekilde çalışır. ', rej: ['Kabul etmek istemiyorsan ', ' seçeneğine dokun. '], det: 'Ayrıntılar: ',
    policy: 'Çerez politikası', req: 'Zorunlu', reqd: 'Oturum, güvenlik ve dil tercihi. Kapatılamaz.',
    an: 'Analiz', and: 'Sitenin nasıl kullanıldığını ölçmemizi sağlar (Google Analytics).',
    mk: 'Pazarlama', mkd: 'Reklamlarımızın sonucunu ölçmemizi ve sana uygun reklam göstermemizi sağlar',
    save: 'Seçimi kaydet', reject: 'Reddet', accept: 'Kabul et', more: 'Çerez ayarları'
  };
  var el = null;
  function close() { if (el) { el.remove(); el = null; } }
  function decide(state) { write(state); close(); apply(state); }
  function open(detail) {
    close();
    if (!document.getElementById('nqc-css')) { var st = document.createElement('style'); st.id = 'nqc-css'; st.textContent = css; document.head.appendChild(st); }
    var cur = read() || {};
    el = document.createElement('div');
    el.className = detail ? 'nqc d' : 'nqc'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', L.dialog); el.setAttribute('aria-live', 'polite');
    var cats = '';
    if (needs.analytics) cats += '<label><input type="checkbox" name="analytics"' + (cur.analytics ? ' checked' : '') + '><span><b>' + L.an + '</b><small>' + L.and + '</small></span></label>';
    if (needs.marketing) cats += '<label><input type="checkbox" name="marketing"' + (cur.marketing ? ' checked' : '') + '><span><b>' + L.mk + '</b><small>' + L.mkd + ' (' + [cfg.pixel && 'Meta Pixel', cfg.ads && 'Google Ads'].filter(Boolean).join(', ') + ').</small></span></label>';
    el.innerHTML = '<div class="w"><div class="t"><h2>' + L.title + '</h2>' +
      '<p>' + L.body + (detail ? '' : L.rej[0] + '<button type="button" class="r" data-a="reject">' + L.reject + '</button>' + L.rej[1]) + L.det + '<a href="' + cfg.policy + '" target="_blank" rel="noopener">' + L.policy + '</a>.</p>' +
      (detail ? '<div class="cats"><label><input type="checkbox" checked disabled><span><b>' + L.req + '</b><small>' + L.reqd + '</small></span></label>' + cats + '</div>' : '') +
      '</div><div class="b">' +
      (detail ? '' : '<button type="button" class="l" data-a="more">' + L.more + '</button>') +
      (detail ? '<button type="button" data-a="save">' + L.save + '</button>' : '') +
      '<button type="button" class="p" data-a="accept">' + L.accept + '</button></div></div>';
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
