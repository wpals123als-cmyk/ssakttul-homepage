(() => {
  const map = document.querySelector('.dispatch-map svg');
  const button = document.querySelector('.dispatch-map button');
  const motion = map.querySelector('animateMotion');
  if (typeof motion.beginElement !== 'function') return;

  const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !preference.matches;
  let visible = false;
  let started = false;

  function update() {
    if (playing && visible && !document.hidden) {
      map.unpauseAnimations();
      if (!started) {
        motion.beginElement();
        started = true;
      }
    } else {
      map.pauseAnimations();
    }
    button.textContent = playing ? '차량 일시정지' : '차량 움직이기';
  }

  button.hidden = false;
  button.addEventListener('click', () => { playing = !playing; update(); });
  preference.addEventListener('change', () => { playing = !preference.matches; update(); });
  document.addEventListener('visibilitychange', update);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(map);
  update();
})();
