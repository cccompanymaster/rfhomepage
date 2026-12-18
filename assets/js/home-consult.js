// 가격 비교 영역의 간편 문의. 상담 접수 응답을 확인한 경우만 전환으로 기록한다.
(() => {
  const form = document.getElementById('home-consult-form');
  if (!form) return;
  const button = document.querySelector('button[form="home-consult-form"]');
  const label = button.textContent;
  const status = form.querySelector('.hi-status');
  const track = (event, params) => {
    try {
      window.gtag?.('event', event, { ...params, page_location: location.origin + location.pathname, page_referrer: '' });
    } catch (_) { /* 측정 오류는 접수 결과에 영향을 주지 않는다. */ }
  };
  if (typeof GAS_URL !== 'string' || typeof window.noahReceipt !== 'function') {
    status.dataset.error = '';
    status.textContent = '전화 상담 신청을 불러오지 못했어요. 새로고침하거나 카카오톡을 이용해 주세요.';
    return;
  }
  button.disabled = false;
  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled || !form.reportValidity() || form.elements.website.value) return;
    const data = new FormData(form);
    const payload = {
      type: 'consult', sendBrochure: false, agree: data.get('agree'),
      name: data.get('name').trim(), phone: data.get('phone').replace(/\D/g, ''),
      timestamp: new Date().toISOString(),
      referrer: window.NOAH_SRC?.text() || document.referrer || '직접 접속'
    };
    const fields = [form.elements.name, form.elements.phone, form.elements.agree];
    fields.forEach(el => { el.disabled = true; });
    button.disabled = true;
    button.textContent = '접수 중…';
    delete status.dataset.error;
    status.textContent = '';
    try {
      const receipt = await window.noahReceipt(GAS_URL, payload);
      status.textContent = '상담 신청이 접수됐어요. 영업일 기준 하루 안에 연락드릴게요. 접수번호 ' + receipt.receiptId;
      form.reset();
      if (!receipt.duplicate) {
        const info = { lead_source: 'home_price', form_type: 'home_price', design: '(none)', from_showcase: 'no' };
        track('consult_submit', { ...info, event_category: 'lead', event_label: 'home_price' });
        track('generate_lead', info);
      }
    } catch (_) {
      status.dataset.error = '';
      status.textContent = '접수를 확인하지 못했어요. 같은 내용으로 다시 시도하거나 카카오톡으로 문의해 주세요.';
      track('form_error', { form_type: 'home_price' });
    } finally {
      fields.forEach(el => { el.disabled = false; });
      button.disabled = false;
      button.textContent = label;
      status.focus({ preventScroll: true });
    }
  });
})();
