
(() => {
  const form = document.getElementById('consult-form');
  const status = document.getElementById('consult-status');
  const complete = document.getElementById('consult-complete');
  const receiptNumber = document.getElementById('consult-receipt-number');
  const button = form.querySelector('button[type=submit]');
  const submitLabel = button.textContent;
  const name = form.elements.namedItem('name');
  const phone = form.elements.namedItem('phone');
  const region = form.elements.namedItem('region');
  const service = form.elements.namedItem('service');
  const address = form.elements.namedItem('address');
  const date = form.elements.namedItem('preferredDate');
  const consent = form.elements.namedItem('consent');

  function updateEarliestDate() {
    date.min = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'Asia/Seoul',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format();
  }

  updateEarliestDate();
  date.addEventListener('focus', updateEarliestDate);
  date.addEventListener('click', event => {
    updateEarliestDate();
    if (typeof date.showPicker !== 'function') return;
    try {
      date.showPicker();
      event.preventDefault();
    } catch {
      // Keep the browser's native date input available.
    }
  });

  const rules = [
    [name, () => !name.value.trim() ? '성함을 입력해 주세요.' :
      name.value.trim().length < 2 ? '성함을 두 글자 이상 입력해 주세요.' : ''],
    [phone, () => !phone.value.trim() ? '연락처를 입력해 주세요.' :
      !/^(?:010[0-9]{8}|01[16789][0-9]{7,8})$/.test(phone.value.replace(/[ -]/g, '')) ? '올바른 휴대폰 번호를 입력해 주세요.' : ''],
    [region, () => region.value ? '' : '시·도를 선택해 주세요.'],
    [service, () => service.value ? '' : '서비스 종류를 선택해 주세요.'],
    [address, () => address.value.trim() ? '' : '방문 주소를 입력해 주세요.'],
    [date, () => date.validity.badInput ? '방문 희망일을 올바르게 선택해 주세요.' :
      date.value && date.value < date.min ? '오늘부터 선택할 수 있습니다.' : ''],
    [consent, () => consent.checked ? '' : '개인정보 수집·이용에 동의해 주세요.']
  ].map(([field, validate]) => {
    const error = document.createElement('div');
    error.id = field.id + '-error';
    error.className = 'consult-field-error';
    error.hidden = true;
    const description = field.getAttribute('aria-describedby');
    const container = field === consent ? field.closest('.privacy') : field.parentElement;
    if (field === consent) container.after(error);
    else container.append(error);

    function check() {
      const message = validate();
      error.textContent = message;
      error.hidden = !message;
      field.setAttribute('aria-invalid', String(Boolean(message)));
      if (message) field.setAttribute('aria-describedby', [description, error.id].filter(Boolean).join(' '));
      else if (description) field.setAttribute('aria-describedby', description);
      else field.removeAttribute('aria-describedby');
      if (field === consent) container.classList.toggle('consult-invalid', Boolean(message));
      return !message;
    }

    const refresh = () => { if (!error.hidden) check(); };
    field.addEventListener('input', refresh);
    field.addEventListener('change', refresh);
    return {field, check};
  });
  form.noValidate = true;


  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (button.disabled) return;
    complete.hidden = true;
    receiptNumber.textContent = '';
    updateEarliestDate();
    const invalid = rules.filter(rule => !rule.check());
    if (invalid.length) {
      status.textContent = '';
      const first = invalid[0].field;
      first.scrollIntoView({block: 'center', behavior: 'instant'});
      first.focus({preventScroll: true});
      return;
    }
    const endpoint = window.SSAKTTUL_CONSULT_API;
    if (!endpoint || endpoint.includes('YOUR-WORKER')) {
      status.textContent = '온라인 접수 기능 연결 준비 중입니다. 전화로 문의해 주세요.';
      return;
    }

    button.disabled = true;
    button.textContent = '접수 중...';
    status.textContent = '접수 중...';
    const data = Object.fromEntries(new FormData(form));
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(data)
      });
      const result = await response.json();
      const saved = response.ok && result?.ok === true &&
        typeof result.id === 'string' && /^WEB-[0-9a-f-]{36}$/i.test(result.id);
      if (saved) {
        status.textContent = '';
        receiptNumber.textContent = result.id;
        form.reset();
        complete.hidden = false;
        complete.focus();
        try { window.PipeOpenAds?.consultSaved(result.id); } catch { /* 광고 오류와 접수 결과 분리 */ }
        return;
      }

      if (response.status === 429) {
        status.textContent = '잠시 후 상담 신청하기를 다시 눌러주세요. 입력 내용은 그대로 남아 있습니다.';
      } else if (result?.error === '접수 저장 실패' || response.status === 400) {
        status.textContent = '접수에 실패했습니다. 입력 내용을 확인한 뒤 상담 신청하기를 다시 눌러주세요.';
      } else {
        status.textContent = '접수 결과를 확인하지 못했습니다. 중복 접수를 방지하려면 010-2062-2814로 접수 여부를 확인한 뒤 다시 신청해 주세요.';
      }
    } catch {
      status.textContent = '접수 결과를 확인하지 못했습니다. 중복 접수를 방지하려면 010-2062-2814로 접수 여부를 확인한 뒤 다시 신청해 주세요.';
    } finally {
      button.textContent = submitLabel;
      button.disabled = false;
    }
  });
})();
