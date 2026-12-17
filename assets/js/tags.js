/* 노아홈페이지 측정 허브 — 광고 픽셀·Clarity는 아래 TAG_IDS에 ID만 넣으면 켜짐 (빈 값 = 꺼짐, 아무것도 불러오지 않음).
   ID를 바꾼 뒤: python3 tools/sync_tags.py → 보안 설정(_headers CSP)·개인정보처리방침 8항·캐시 버전(?v=)이 같이 바뀜.
   (주간 'SEO 측정' 워크플로가 --check 로 확인)
   GA4는 각 페이지 <head>의 gtag가 그대로 담당하고, 페이지의 gtag('event', …) 중 아래 표에 있는 이벤트는
   켜진 광고 도구에도 그 도구의 이벤트 이름으로 같이 보냄. 이름·연락처·문의 내용은 어떤 도구로도 보내지 않음. */
(function () {
  'use strict';
  var TAG_IDS = {
    naver: 's_36bbab55facd', // noahhomepage.co.kr 검색광고 전환 추적용 공개 공통키
    meta: '', // Meta 픽셀 ID
    kakao: '', // 카카오 픽셀 & SDK Track ID
    karrot: '', // 당근 전환 추적 코드 ID
    clarity: 'wrzc98zj2h' // Microsoft Clarity 프로젝트 ID (예전에 태그 관리자 GTM-WZWCZTKJ 안에 있던 것)
  };
  // One shared hub per document, including pages embedded as showroom previews.
  if (window.noahTagHubReady) return;
  window.noahTagHubReady = true;
  var adConsentKey = 'cc_ad_measure_v1', adChoice = '';
  try { adChoice = localStorage.getItem(adConsentKey) || ''; } catch (_) {}
  var canonical = document.querySelector('link[rel="canonical"]');
  var page = canonical ? new URL(canonical.href).pathname : /^\/intake(?:\.html|\/)?$/.test(location.pathname) ? '/intake' : '';
  page = page === '/' ? '/' : page.replace(/\/$/, '');
  var firstParty = !!page && window.top === window && ['noahhomepage.co.kr','www.noahhomepage.co.kr','localhost','127.0.0.1'].includes(location.hostname);
  var production = firstParty && /^(?:www\.)?noahhomepage\.co\.kr$/.test(location.hostname);
  var legal = page === '/privacy' || page === '/terms';
  var source = '', active = false, lastPurchase = '';

  function channel() {
    var query = new URLSearchParams(location.search), host = '', previous = '';
    try { host = new URL(document.referrer).hostname; } catch (_) {}
    try { previous = sessionStorage.getItem('noah_metrics_channel') || ''; } catch (_) {}
    if (['NaPm','n_media','n_keyword','n_query','n_ad','n_campaign'].some(function(k){return query.has(k);})) return 'naver_ads';
    if (['gclid','wbraid','gbraid'].some(function(k){return query.has(k);})) return 'google_ads';
    if (/^(cpc|ppc|paidsearch)$/i.test(query.get('utm_medium') || '')) {
      if (/^naver$/i.test(query.get('utm_source') || '')) return 'naver_ads';
      if (/^google$/i.test(query.get('utm_source') || '')) return 'google_ads';
    }
    if (query.has('utm_source')) return 'campaign';
    if (query.has('fbclid')) return 'social';
    if (/^(?:www\.)?noahhomepage\.co\.kr$/.test(host) || host === location.hostname) return previous || 'internal';
    if (!host) return 'direct';
    if (/(^|\.)(chatgpt\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/.test(host)) return 'ai';
    if (/(^|\.)(instagram\.com|facebook\.com|kakao\.com|youtube\.com|blog\.naver\.com|cafe\.naver\.com|t\.co|x\.com)$/.test(host)) return 'social';
    if (/(^|\.)naver\.com$/.test(host)) return 'naver';
    if (/(^|\.)google\.(com|co\.kr)$/.test(host)) return 'google';
    if (/(^|\.)(bing\.com|daum\.net|duckduckgo\.com)$/.test(host)) return 'other_search';
    return 'referral';
  }
  function record(event) {
    if (!active || adChoice !== 'yes') return;
    fetch('/api/metrics', {
      method: 'POST', credentials: 'omit', referrerPolicy: 'origin', keepalive: true,
      headers: {'X-Noah-Event': event, 'X-Noah-Page': page, 'X-Noah-Source': source}
    }).catch(function () {});
  }
  // No site-wide prompt. Only the visitor can open these settings in the privacy policy.
  function showAdChoice() {
    if (!firstParty || page !== '/privacy') return;
    var settings = document.getElementById('cookie-settings');
    if (!settings) return;
    var status = settings.querySelector('[role="status"]');
    var buttons = settings.querySelectorAll('button[data-choice]');
    function refresh() {
      status.textContent = adChoice === 'yes' ? '현재 동의한 상태예요.' : adChoice === 'no' ? '현재 거절한 상태예요.' : '아직 선택하지 않았어요.';
      buttons.forEach(function(button) {
        button.disabled = button.dataset.choice === adChoice;
        button.setAttribute('aria-pressed', String(button.disabled));
      });
    }
    buttons.forEach(function(button) {
      button.onclick = function() {
        var choice = button.dataset.choice;
        try { localStorage.setItem(adConsentKey, choice); }
        catch (_) { status.textContent = '선택을 저장하지 못했어요. 브라우저의 사이트 데이터 설정을 확인해 주세요.'; return; }
        adChoice = choice;
        if (adChoice === 'no') {
          try { sessionStorage.removeItem('noah_metrics_channel'); } catch (_) {}
          if (active) { location.reload(); return; }
        } else { startMeasurement(); }
        refresh();
      };
    });
    refresh();
    settings.hidden = false;
  }
  window.addEventListener('storage', function(e) {
    if (active && (e.key === adConsentKey || e.key === null) && e.newValue !== 'yes') location.reload();
  });

  var CONTACT = { meta: 'Contact' };
  var MAP = {
    generate_lead: { naver: 'lead', meta: 'Lead', kakao: 'participation', karrot: 'Lead' },
    purchase: { naver: 'purchase', meta: 'Purchase', kakao: 'purchase', karrot: 'Purchase' },
    contact_call: CONTACT, contact_kakao: CONTACT, contact_naver_talk: CONTACT
  };

  function load(src, onload) {
    var s = document.createElement('script');
    s.async = true; s.src = src;
    if (onload) s.onload = onload;
    document.head.appendChild(s);
  }
  function safely(run) { try { run(); } catch (e) { /* 태그 오류가 페이지를 멈추면 안 됨 */ } }

  // WCS reads the full address and referrer. Skip URLs with form fields,
  // payment return values or private contact details before loading the SDK.
  function safeAdUrl(address) {
    if (!address) return true;
    try {
      var url = new URL(address), text = decodeURIComponent(url.href);
      if (url.username || url.password || /[\w.+-]+@[\w.-]+\.[a-z]{2,}|\b01[016789][- .]?\d{3,4}[- .]?\d{4}\b/i.test(text)) return false;
      if (url.hash && !/^#[\w-]{1,64}$/.test(url.hash)) return false;
      return Array.from(url.searchParams.keys()).every(function(key) {
        return /^(NaPm|n_[a-z_]+|utm_(source|medium|campaign|term|content|id)|gclid|gbraid|wbraid|fbclid|add)$/i.test(key);
      });
    } catch (_) { return false; }
  }
  var naverEnabled = false, naverReady = false, naverQueue = [], kakaoQueue = [], karrotQueue = [];
  function startMeasurement() {
    if (active || !firstParty || adChoice !== 'yes') return;
    source = channel();
    try { sessionStorage.setItem('noah_metrics_channel', source); } catch (_) {}
    active = true;
    record('view');
    if (!production) return;
    naverEnabled = Boolean(TAG_IDS.naver && safeAdUrl(location.href) && safeAdUrl(document.referrer));
    if (naverEnabled) load('https://wcs.naver.net/wcslog.js', function () {
      window.wcs_add = window.wcs_add || {};
      window.wcs_add.wa = TAG_IDS.naver;
      if (adChoice !== 'yes' || !window.wcs || typeof window.wcs_do !== 'function') return;
      window.wcs.inflow('noahhomepage.co.kr');
      window.wcs_do();
      naverReady = true;
      while (naverQueue.length) window.wcs.trans(naverQueue.shift());
    });
    if (TAG_IDS.meta) {
      var fbq = window.fbq = function () { fbq.callMethod ? fbq.callMethod.apply(fbq, arguments) : fbq.queue.push(arguments); };
      if (!window._fbq) window._fbq = fbq;
      fbq.push = fbq; fbq.loaded = true; fbq.version = '2.0'; fbq.queue = [];
      fbq('init', TAG_IDS.meta);
      fbq('track', 'PageView');
      load('https://connect.facebook.net/en_US/fbevents.js');
    }
    if (TAG_IDS.kakao) load('https://t1.daumcdn.net/kas/static/kp.js', function () {
      if (!window.kakaoPixel) return;
      window.kakaoPixel(TAG_IDS.kakao).pageView();
      while (kakaoQueue.length) kakaoQueue.shift()();
    });
    if (TAG_IDS.karrot) load('https://karrot-pixel.business.daangn.com/0.2/karrot-pixel.umd.js', function () {
      if (!window.karrotPixel) return;
      window.karrotPixel.init(TAG_IDS.karrot);
      window.karrotPixel.track('ViewPage');
      while (karrotQueue.length) karrotQueue.shift()();
    });
  }
  startMeasurement();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',showAdChoice,{once:true}); else showAdChoice();
  if (TAG_IDS.clarity && !legal) {
    window.clarity = window.clarity || function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    load('https://www.clarity.ms/tag/' + encodeURIComponent(TAG_IDS.clarity));
  }

  function fanOut(name, params) {
    var map = MAP[name];
    params = params || {};
    var value = Number(params.value) || 0;
    if (TAG_IDS.clarity && window.clarity) safely(function () { window.clarity('event', name); });
    if (!active || adChoice !== 'yes') return;
    if (name === 'purchase') {
      if (page !== '/checkout' || !Number.isSafeInteger(value) || value <= 0 || !/^noah_[\da-f-]{36}$/i.test(params.transaction_id || '')) return;
      try { lastPurchase = sessionStorage.getItem('noah_metric_purchase') || lastPurchase; } catch (_) {}
      if (lastPurchase === params.transaction_id) return;
      lastPurchase = params.transaction_id;
      try { sessionStorage.setItem('noah_metric_purchase', lastPurchase); } catch (_) {}
    }
    var ownEvent = {generate_lead: page === '/checkout' ? 'order' : 'consult', purchase:'purchase', intake_submit:'intake', brochure_submit:'brochure'}[name];
    if (ownEvent) record(ownEvent);
    if (!map || !production) return;
    if (naverEnabled && map.naver && safeAdUrl(location.href) && safeAdUrl(document.referrer)) {
      var conv = { type: map.naver };
      if (map.naver === 'purchase') conv.value = String(value);
      safely(function () { naverReady ? window.wcs.trans(conv) : naverQueue.push(conv); });
    }
    if (TAG_IDS.meta && map.meta) safely(function () { window.fbq('track', map.meta, value ? { value: value, currency: 'KRW' } : {}); });
    if (TAG_IDS.kakao && map.kakao) {
      var k = function () { var px = window.kakaoPixel(TAG_IDS.kakao); if (map.kakao === 'purchase') px.purchase({ total_price: String(value), currency: 'KRW' }); else px[map.kakao](); };
      safely(function () { window.kakaoPixel ? k() : kakaoQueue.push(k); });
    }
    if (TAG_IDS.karrot && map.karrot) {
      var c = function () { window.karrotPixel.track(map.karrot, map.karrot === 'Purchase' ? { total_price: String(value) } : undefined); };
      safely(function () { window.karrotPixel ? c() : karrotQueue.push(c); });
    }
  }

  // 페이지의 gtag('event', 이름, 값)을 감싸서, GA4로 보내는 그대로 광고 도구에도 전달
  var original = window.gtag;
  window.gtag = function () {
    if (typeof original === 'function') original.apply(this, arguments);
    if (arguments[0] === 'event') fanOut(arguments[1], arguments[2]);
  };
  window.noahTrack = function (name, params) { window.gtag('event', name, params || {}); };
})();

