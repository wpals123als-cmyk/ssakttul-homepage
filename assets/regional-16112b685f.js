// Only the main form holds consultation details. Page defaults never replace user input.
(() => {
  const el = id => document.getElementById(id);
  const local = el('nationwide-consult').dataset;
  const state = el('state'), type = el('serviceType');
  const region = el('c-region'), service = el('c-service'), address = el('c-address');
  const placeholder = address.placeholder;
  const labels = {drain:'하수구 막힘',sink:'싱크대 막힘',toilet:'변기 막힘',pipe:'배관 막힘',faucet:'기타 상담'};
  const previous = new Map();
  function set(field, value) {
    if (field.value && field.value !== previous.get(field)) return;
    if (field.value !== value) {
      field.value = value;
      field.dispatchEvent(new Event('change', {bubbles:true}));
    }
    previous.set(field, value);
  }
  function suggest() {
    if (!el('localities')) return;
    const here = local.region === region.value;
    if (here) address.setAttribute('list','localities');
    else address.removeAttribute('list');
    address.placeholder = here ? local.example : placeholder;
  }
  function update() {
    set(region, state ? state.value : local.region);
    set(service, type ? labels[type.value] || '' : local.service);
    suggest();
  }
  for (const input of [state,type]) input?.addEventListener('change', update);
  region.addEventListener('change',suggest);
  el('consult-form').addEventListener('reset', () => {
    previous.clear();
    requestAnimationFrame(update);
  });
  update();
  window.addEventListener('pageshow', update);
})();
