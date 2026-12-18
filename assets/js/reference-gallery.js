(() => {
  const gallery = document.querySelector('#showroom');
  const screens = gallery.querySelectorAll('[data-screen]');
  const filters = gallery.querySelectorAll('[data-filter]');
  const cards = gallery.querySelectorAll('.edition');
  const count = gallery.querySelector('output');

  // 작은 화면에서는 업종을 한 줄에 모두 밀어 넣지 않고 기본 선택창으로 연다.
  const sectors = document.createElement('select');
  sectors.setAttribute('aria-label', '업종 선택');
  sectors.add(new Option('업종 선택', ''));
  filters.forEach(tab => {
    if (!['all', 'new'].includes(tab.dataset.filter)) {
      sectors.add(new Option(tab.textContent, tab.dataset.filter));
    }
  });
  count.before(sectors);
  sectors.addEventListener('change', () => select('category', sectors.value || 'all', 'all'));

  const small = window.matchMedia('(max-width: 720px)');
  function render() {
    const url = new URL(location.href);
    const selection = url.searchParams.get('category');
    const category = Array.from(filters).some(tag => tag.dataset.filter === selection) ? selection : 'all';
    const view = url.searchParams.get('view');
    const mode = ['desktop', 'mobile'].includes(view) ? view : (small.matches ? 'mobile' : 'desktop');
    gallery.dataset.mode = mode;
    sectors.value = ['all', 'new'].includes(category) ? '' : category;
    screens.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.screen === mode)));
    filters.forEach(tab => tab.setAttribute('aria-pressed', String(tab.dataset.filter === category)));
    let visible = 0;
    cards.forEach(card => {
      const matches = category === 'all' || category === card.dataset.sector ||
        (category === 'new' && card.hasAttribute('data-new'));
      card.hidden = !matches;
      if (matches) visible += 1;
    });
    count.textContent = visible + '개 디자인';
  }

  function select(key, value, defaultValue) {
    const url = new URL(location.href);
    if (value === defaultValue) url.searchParams.delete(key);
    else url.searchParams.set(key, value);
    history.replaceState(history.state, '', url);
    render();
  }

  screens.forEach(tab => tab.addEventListener('click', () => select('view', tab.dataset.screen)));
  filters.forEach(tab => tab.addEventListener('click', () => select('category', tab.dataset.filter, 'all')));
  small.addEventListener('change', render);
  window.addEventListener('pageshow', render);
  render();
})();
