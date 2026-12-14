// Share the same selection as the home showroom, including the 14-day expiry.
(() => {
  if (window.top !== window.self) return;
  const slug = location.pathname.split('/').filter(Boolean).pop().replace(/\.html$/, '');
  const nameKo = document.querySelector('meta[name="reference-name"]')?.content
    || document.title.split(/\s+[—–|·]\s+/)[0].trim();
  const dock = document.createElement('aside');
  dock.className = 'fab-back';
  dock.setAttribute('aria-label', '노아홈페이지 디자인 미리보기');
  const shadow = dock.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <style>
      :host { position:fixed; z-index:900; right:0; top:58%; color:#fff;
        font:600 13px/1.35 "Pretendard Variable",sans-serif; letter-spacing:-.01em; text-align:left; transform:translateY(-50%); }
      nav { display:flex; align-items:center; padding:4px; background:#121316; color:white; border-radius:28px;
        box-shadow:0 3px 22px #0003; border:1px solid #ffffff38; }
      a,button { display:flex; align-items:center; justify-content:center; gap:6px; height:40px;
        cursor:pointer; font:inherit; color:inherit; padding:0 14px; border:0; text-decoration:none; background:none; border-radius:25px; }
      a:hover,button:hover { background:#ffffff20; }
      .choose { color:#171719; background:white; } .choose:hover { background:#ffe2d6; }
      button { padding:0; width:36px; font-size:18px; }
      .close { margin-right:2px } button.reopen { display:none; padding:0 14px; width:auto; font-size:13px; }
      .collapsed a,.collapsed .close { display:none } .collapsed .reopen { display:flex; }
      nav.collapsed {border-radius:10px 0 0 10px;padding:0}
      nav:not(.collapsed){margin-right:12px}
      .collapsed .reopen{writing-mode:vertical-rl;letter-spacing:.08em;padding:14px 0;width:34px;height:auto}
      :focus-visible { outline:3px solid #f77442; outline-offset:2px }
      @media(max-width:600px) { .collapsed .reopen{width:28px;font-size:12px} }
    </style>
    <nav class="collapsed">
      <a href="/references" aria-label="노아홈페이지 시안 목록으로 돌아가기">← 시안 목록</a>
      <a class="choose" href="/contact">이 디자인으로 상담</a>
      <button type="button" class="close" aria-label="시안 메뉴 접기">×</button>
      <button type="button" class="reopen" aria-label="노아홈페이지 시안 메뉴 펼치기">시안 메뉴</button>
    </nav>`;
  document.body.append(dock);
  const nav = shadow.querySelector('nav');
  // 목록으로 돌아갈 때 선택했던 업종과 화면 크기를 유지한다.
  if (document.referrer) {
    const back = new URL(document.referrer);
    if (back.origin === location.origin && /^\/references(?:\.html)?\/?$/.test(back.pathname)) {
      const link = new URL('/references', location.origin);
      for (const key of ['category', 'view']) {
        const value = back.searchParams.get(key);
        if (value) link.searchParams.set(key, value);
      }
      shadow.querySelector('a').href = link.href;
    }
  }
  const close = shadow.querySelector('.close');
  const open = shadow.querySelector('.reopen');
  close.onclick = () => { nav.classList.add('collapsed'); open.focus(); };
  open.onclick = () => { nav.classList.remove('collapsed'); close.focus(); };
  nav.addEventListener('keydown', event => {
    if (event.key === 'Escape') close.click();
  });
  document.addEventListener('pointerdown', event => {
    if (event.target !== dock) nav.classList.add('collapsed');
  });
  shadow.querySelector('.choose').addEventListener('click', () => {
    try {
      localStorage.setItem('noah_pick', JSON.stringify({ slug, nameKo, ts:Date.now() }));
    } catch { /* 상담 페이지에서 직접 선택할 수 있습니다. */ }
    window.gtag?.('event', 'select_item', {
      item_list_name: 'reference', items: [{item_id:slug,item_name:nameKo}]
    });
  });
})();
