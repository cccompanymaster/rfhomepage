// 각 샘플의 선택 결과는 해당 페이지에만 표시한다.
(() => {
  const dialog = document.getElementById('planner');
  const result = document.querySelector('[data-plan]');
  const options = () => Array.from(dialog.querySelectorAll('input:checked'));
  function describe() {
    dialog.querySelector('output').textContent = options().map(input => input.dataset.tip).join(' ');
  }
  for (const button of document.querySelectorAll('[data-plan-open]')) {
    button.addEventListener('click', () => {
      const selected = Array.from(dialog.querySelectorAll('input')).find(input => input.value === button.dataset.planOpen);
      if (selected) selected.checked = true;
      describe();
      dialog.showModal();
    });
  }
  dialog.addEventListener('change', describe);
  dialog.addEventListener('close', () => {
    if (dialog.returnValue !== 'apply') return;
    result.textContent = options().map(input => input.value).join(' · ') + ' — ' + dialog.querySelector('output').textContent;
    result.hidden = false;
    result.focus({ preventScroll: true });
    result.scrollIntoView({block: 'center'});
    dialog.returnValue = '';
  });
  for (const panel of document.querySelectorAll('[data-stage]')) {
    const frames = Array.from(panel.querySelectorAll('[data-frame]'));
    const controls = Array.from(panel.querySelectorAll('[data-show]'));
    let index = 0;
    function show(n) {
      index = (n + frames.length) % frames.length;
      frames.forEach((frame, i) => { frame.hidden = i !== index; });
      controls.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
      for (const label of panel.querySelectorAll('[data-label]')) {
        label.textContent = frames[index].dataset[label.dataset.label];
      }
    }
    controls.forEach((button, n) => button.addEventListener('click', () => show(n)));
    for (const button of panel.querySelectorAll('[data-step]')) {
      button.addEventListener('click', () => show(index + Number(button.dataset.step)));
    }
    panel.addEventListener('keydown', event => {
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        show(index + (event.key === 'ArrowLeft' ? -1 : 1));
      }
    });
    let start;
    panel.addEventListener('touchstart', event => { start = event.touches[0]; }, { passive: true });
    panel.addEventListener('touchend', event => {
      if (!start) return;
      const delta = event.changedTouches[0].clientX - start.clientX;
      if (Math.abs(delta) > 50 && Math.abs(delta) > Math.abs(event.changedTouches[0].clientY - start.clientY)) {
        show(index + (delta > 0 ? -1 : 1));
      }
      start = null;
    });
  }
})();
