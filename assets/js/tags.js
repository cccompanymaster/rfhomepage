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
  function showAdChoice() {
    var privacy = page === '/privacy';
    if (!firstParty || (adChoice && !privacy) || document.getElementById('cc-ad-choice')) return;
    var panel = document.createElement('section'); panel.id = 'cc-ad-choice';
    panel.setAttribute('aria-label', '선택 측정 설정');
    panel.style.cssText = (privacy ? 'margin:16px 0;' : 'position:fixed;bottom:12px;left:12px;z-index:10000;max-width:min(390px,calc(100% - 24px));') +
      'padding:12px 16px;background:#fff;color:#18202a;border:1px solid #a4a9b2;border-radius:12px;box-shadow:0 3px 18px #0002;font:14px/1.5 sans-serif;text-align:left;';
    var p = document.createElement('p');
    p.textContent = '방문 경로와 신청·구매를 집계하고 네이버 광고 성과를 측정합니다. ' + (adChoice ? (adChoice === 'yes' ? '현재 허용 중입니다.' : '현재 거절 상태입니다.') : '측정을 허용하시겠어요?');
    p.style.margin = '0 0 8px';
    panel.appendChild(p);
    [['yes','측정 허용'],['no','거절']].forEach(function(item) {
      var b = document.createElement('button'); b.type='button'; b.textContent=item[1]; b.disabled=adChoice===item[0];
      b.style.cssText = 'margin-right:8px;padding:5px 12px;background:white;color:#18202a;border:1px solid #868b94;border-radius:6px;cursor:pointer;';
      b.onclick=function(){
        try { localStorage.setItem(adConsentKey,item[0]); }
        catch (_) { p.textContent='설정을 저장할 수 없습니다. 브라우저의 저장 권한을 확인해 주세요.'; return; }
        adChoice=item[0];
        if (adChoice === 'no') {
          try { sessionStorage.removeItem('noah_metrics_channel'); } catch (_) {}
          if (active) { location.reload(); return; }
        } else { startMeasurement(); }
        panel.remove();
        if (privacy) showAdChoice();
      };
      panel.appendChild(b);
    });
    if (!privacy) {
      var link = document.createElement('a'); link.href='/privacy#p8'; link.textContent='개인정보처리방침'; link.style.textDecoration='underline'; panel.appendChild(link);
    }
    (privacy && document.querySelector('#p8') || document.body).appendChild(panel);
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

