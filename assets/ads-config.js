// 싹뚫배관 | 공개 설치 ID만 허용. 비밀번호, API 키, 토큰을 넣지 마세요.
// 매체별 enabled와 ID를 모두 설정해야 시작합니다. 사전 동의가 필요할 때는
// waitForConsent를 true로 두고 매 페이지에서 별도의 동의 관리 도구를 연동하세요.
window.PIPEOPEN_ADS_CONFIG = Object.freeze({
  waitForConsent: true,
  naver: Object.freeze({ enabled: false, wa: '', phoneType: 'custom001', kakaoType: '' }),
  karrot: Object.freeze({ enabled: false, pixelId: '' })
});
