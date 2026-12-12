(() => {
  'use strict';
  const dialog = document.getElementById('workflow-guide');
  const openers = [...document.querySelectorAll('[data-workflow-guide]')];
  let opener = null;
  const scroll = dialog.querySelector('.guide-scroll');
  const steps = [...dialog.querySelectorAll('.guide-step')];
  const tabs = [...dialog.querySelectorAll('[data-guide-index]')];
  const previous = dialog.querySelector('.guide-prev');
  const next = dialog.querySelector('.guide-next');
  const start = dialog.querySelector('.guide-start');
  const position = dialog.querySelector('.guide-position');
  let active = 0;
  let frame = 0;
  function select(index) {
    active = index;
    tabs.forEach((tab, i) => {
      if (i === active) tab.setAttribute('aria-current', 'step');
      else tab.removeAttribute('aria-current');
    });
    previous.disabled = active === 0;
    next.hidden = active === steps.length - 1;
    start.hidden = !next.hidden;
    position.textContent = `0${active + 1} / 04`;
  }
  function go(index, smooth = true) {
    const target = steps[Math.max(0, Math.min(steps.length - 1, index))];
    scroll.scrollTo({ top: target.offsetTop - steps[0].offsetTop,
      behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'instant' });
  }
  openers.forEach(trigger => trigger.addEventListener('click', event => {
    event.preventDefault();
    opener = trigger;
    dialog.showModal();
    document.body.classList.add('has-workflow-guide');
    document.dispatchEvent(new Event('workflow-guide-state'));
    go(0, false);
    select(0);
  }));
  dialog.querySelector('.guide-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => {
    document.body.classList.remove('has-workflow-guide');
    document.dispatchEvent(new Event('workflow-guide-state'));
    opener?.focus({ preventScroll: true });
  });
  tabs.forEach((tab, index) => tab.addEventListener('click', () => go(index)));
  previous.addEventListener('click', () => go(active - 1));
  next.addEventListener('click', () => go(active + 1));
  start.addEventListener('click', () => {
    dialog.close();
    const templates = document.getElementById('templates');
    templates.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    const link = templates.querySelector('a');
    link?.focus({ preventScroll: true });
  });
  scroll.addEventListener('scroll', () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const origin = steps[0].offsetTop;
      let nearest = 0;
      steps.forEach((step, i) => {
        if (Math.abs(step.offsetTop - origin - scroll.scrollTop) < Math.abs(steps[nearest].offsetTop - origin - scroll.scrollTop)) nearest = i;
      });
      if (nearest !== active) select(nearest);
    });
  }, { passive: true });
  dialog.addEventListener('keydown', event => {
    if (!['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home') go(0);
    else if (event.key === 'End') go(steps.length - 1);
    else go(active + (['ArrowDown', 'PageDown'].includes(event.key) ? 1 : -1));
  });
  select(0);
})();
