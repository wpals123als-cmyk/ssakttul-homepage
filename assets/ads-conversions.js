// pipeopen.com | 광고 코드 실패 시에도 전화 연결과 기존 접수 처리를 그대로 유지합니다.
(() => {
  'use strict';
  if (window.PipeOpenAds) return;
  const config = window.PIPEOPEN_ADS_CONFIG || {};
  const naver = config.naver || {};
  const karrot = config.karrot || {};
  const idOK = id => typeof id === 'string' && /^[a-zA-Z0-9_-]{1,120}$/.test(id);
  const tracked = new Set();
  const sends = [];
  let consent = config.waitForConsent === false;
  let started = false;
  const lastClick = { phone_click: -Infinity, kakao_click: -Infinity };

  // 양식의 필수 개인정보 동의와 광고 동의는 별개입니다.
  function permitted() {
    if (!consent || !['https://pipeopen.com', 'https://www.pipeopen.com'].includes(location.origin) ||
        navigator.globalPrivacyControl === true || navigator.doNotTrack === '1') return false;
    // 외부 SDK도 현재 주소와 유입 주소를 읽을 수 있습니다.
    const sensitiveKey = /^(?:name|phone|mobile|tel|email|address|details|receipt|receipt_id|성함|이름|전화번호|연락처|주소)$/i;
    for (const source of [location.href, document.referrer]) {
      if (!source) continue;
      try {
        const u = new URL(source);
        if ([...u.searchParams.keys()].some(key => sensitiveKey.test(key))) return false;
        if (/WEB-[a-f0-9-]{36}|(?:^|[^\d])01[016789][ -]?\d{3,4}[ -]?\d{4}(?!\d)|[\w.+-]+@[\w.-]+\.[a-z]{2,}/i.test(decodeURIComponent(source))) return false;
      } catch { return false; }
    }
    return true;
  }

  // 매체별 비동기 로드. SDK 준비 중의 이벤트 이름만 최대 10초간 보관합니다.
  function connect(src, init) {
    const pending = [];
    let send, failed = false;
    function stop() { failed = true; pending.length = 0; }
    function push(type) {
      if (failed || !permitted()) return;
      if (!send) { if (pending.length < 20) pending.push(type); return; }
      try { send(type); } catch { stop(); }
    }
    sends.push({ push, clear: () => { pending.length = 0; } });
    const tag = document.createElement('script');
    const timeout = setTimeout(stop, 10000);
    tag.async = true;
    tag.src = src;
    tag.onerror = () => { clearTimeout(timeout); stop(); };
    tag.onload = () => {
      clearTimeout(timeout);
      if (failed || !permitted()) return stop();
      try {
        send = init();
        pending.splice(0).forEach(push);
      } catch { stop(); }
    };
    document.head.appendChild(tag);
  }

  function start() {
    if (started || !permitted()) return;
    started = true;
    if (naver.enabled === true && idOK(naver.wa) && !window.wcs && !window.wcs_add) {
      try {
        connect('https://wcs.naver.net/wcslog.js', () => {
          window.wcs_add = window.wcs_add || {};
          window.wcs_add.wa = naver.wa;
          window.wcs.inflow('pipeopen.com');
          window.wcs_do();
          return type => {
            if (type === 'consult_success') window.wcs.trans({ type: 'lead' });
            const custom = type === 'phone_click' ? naver.phoneType :
              type === 'kakao_click' && naver.kakaoType !== naver.phoneType ? naver.kakaoType : '';
            if (/^custom0(?:0[1-9]|10)$/.test(custom)) window.wcs.trans({ type: custom });
          };
        });
      } catch { /* 매체 간 오류 격리 */ }
    }
    if (karrot.enabled === true && idOK(karrot.pixelId) && !window.karrotPixel) {
      try {
        connect('https://karrot-pixel.business.daangn.com/karrot-pixel.js', () => {
          window.karrotPixel.init(karrot.pixelId);
          window.karrotPixel.track('ViewPage');
          return type => {
            if (type === 'phone_click') window.karrotPixel.track('Lead');
            if (type === 'consult_success') window.karrotPixel.track('SubmitApplication');
            // Do not report a Kakao link click as a completed application.
          };
        });
      } catch { /* 매체 간 오류 격리 */ }
    }
  }

  function record(type) {
    // 진단용 브라우저 이벤트입니다. 폼 값, URL, 접수번호는 담지 않습니다.
    window.dispatchEvent(new CustomEvent('pipeopen:metric', { detail: type }));
    sends.forEach(sender => sender.push(type));
  }

  window.PipeOpenAds = Object.freeze({
    setConsent(allowed) {
      consent = allowed === true;
      if (!consent) sends.forEach(sender => sender.clear());
      else start();
    },
    consultSaved(receipt) {
      if (typeof receipt !== 'string' ||
          !/^WEB-[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(receipt)) return;
      const key = receipt.toLowerCase();
      if (tracked.has(key)) return;
      tracked.add(key); // 현재 문서의 메모리에서만 중복 확인
      record('consult_success');
    }
  });

  document.addEventListener('click', event => {
    if (!event.isTrusted || event.defaultPrevented || event.button !== 0) return;
    const link = event.target.closest?.('a[href]');
    if (!link) return;
    const href = link.getAttribute('href');
    const type = href.replace(/[\s()-]/g, '').toLowerCase() === 'tel:01020622814'
      ? 'phone_click' : href === 'https://pf.kakao.com/_xoRxmPX' ? 'kakao_click' : '';
    const now = performance.now();
    if (!type || now - lastClick[type] < 2000) return;
    lastClick[type] = now;
    record(type);
  });
  start();
})();
