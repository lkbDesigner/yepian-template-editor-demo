(() => {
  'use strict';
  const header = document.querySelector('.site-header');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 1001px)');
  const motionOK = () => !reducedMotion.matches;
  const templateSheet = document.getElementById('all-templates-sheet');
  const galleryMore = document.getElementById('gallery-more');
  galleryMore.addEventListener('click', () => {
    templateSheet.showModal();
    document.body.classList.add('has-template-sheet');
    schedulePlaneCycle();
    templateSheet.querySelector('.template-sheet-body').scrollTop = 0;
  });
  templateSheet.querySelector('.template-sheet-close').addEventListener('click', () => templateSheet.close());
  templateSheet.addEventListener('click', event => {
    if (event.target !== templateSheet) return;
    const box = templateSheet.getBoundingClientRect();
    if (event.clientY < box.top || event.clientY > box.bottom || event.clientX < box.left || event.clientX > box.right) templateSheet.close();
  });
  templateSheet.addEventListener('close', () => {
    document.body.classList.remove('has-template-sheet');
    schedulePlaneCycle();
    galleryMore.focus({ preventScroll: true });
  });
  document.addEventListener('workflow-guide-state', () => schedulePlaneCycle());
  document.querySelector('.back-top').addEventListener('click', () => {
    document.querySelector('.brand').focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });

  // Match the reference's scroll-driven card stack without a rendering library.
  const hero = document.querySelector('.hero');
  const heroTitle = hero.querySelector('h1');
  function syncHeroSurface() {
    document.body.style.setProperty('--home-header-height', `${header.offsetHeight}px`);
    document.body.style.setProperty('--home-surface-height', `${header.offsetHeight + hero.offsetHeight}px`);
  }
  const heroSurfaceObserver = new ResizeObserver(syncHeroSurface);
  heroSurfaceObserver.observe(header);
  heroSurfaceObserver.observe(hero);
  syncHeroSurface();
  const heroPlanes = [...hero.querySelectorAll('.hero-preview')];
  const defaultPlane = hero.querySelector('.hero-preview.center');
  const secondPlane = hero.querySelector('.hero-preview.right');
  const thirdPlane = hero.querySelector('.hero-preview.left');
  const heroShowcase = hero.querySelector('.hero-showcase');
  let planeHovered = false;
  let planeVisible = true;
  let planeAssetsReady = false;
  const planeHoldTime = 2000;
  const planeHoverDelay = 120;
  const planeCooldown = 1180;
  let lastPlaneHoverPoint = null;
  let planeSwitchReadyAt = 0;
  let planeHoverTimer = null;
  let pendingPlane = null;
  let pendingPlanePoint = null;
  let planeCycleTimer = null;
  const planeMotions = new WeakMap();
  let planeRevision = 0;
  let schemeChanging = false;
  let schemeMotions = [];
  let schemeRevision = 0;
  const planeTimings = [
    { duration: 900, delay: 0 },
    { duration: 960, delay: 75 },
    { duration: 1020, delay: 150 }
  ];
  const planeOrders = new Map([
    [defaultPlane, [defaultPlane, secondPlane, thirdPlane]],
    [secondPlane, [secondPlane, thirdPlane, defaultPlane]],
    [thirdPlane, [thirdPlane, defaultPlane, secondPlane]]
  ]);
  function activateHeroPlane(plane) {
    const order = planeOrders.get(plane);
    const animate = motionOK() &&
      !!defaultPlane.dataset.planeRank && !plane.classList.contains('is-plane-active');
    // Capture current positions before cancelling motion, including interrupted moves.
    const previous = animate ? heroPlanes.map(item => getComputedStyle(item).transform) : null;
    const revision = ++planeRevision;
    heroPlanes.forEach(item => planeMotions.get(item)?.cancel());
    hero.classList.toggle('is-plane-switching', animate);
    if (animate) planeSwitchReadyAt = performance.now() + planeCooldown;
    heroPlanes.forEach(item => {
      item.classList.toggle('is-plane-active', item === plane);
      item.dataset.planeRank = String(order.indexOf(item) + 1);
    });
    if (!animate) return;
    const targets = heroPlanes.map(item => getComputedStyle(item).transform);
    const motions = heroPlanes.map((item, index) => {
      const timing = planeTimings[order.indexOf(item)];
      // One continuous transform per card replaces competing CSS motion and arc motion.
      const motion = item.animate([
        { transform: previous[index] }, { transform: targets[index] }
      ], { ...timing, easing: 'cubic-bezier(.28,.12,.22,1)', fill: 'backwards' });
      planeMotions.set(item, motion);
      return motion;
    });
    Promise.allSettled(motions.map(motion => motion.finished)).then(() => {
      if (revision !== planeRevision) return;
      hero.classList.remove('is-plane-switching');
    });
  }
  activateHeroPlane(defaultPlane);
  function cancelPlaneHover() {
    clearTimeout(planeHoverTimer);
    planeHoverTimer = null;
    pendingPlane = null;
    pendingPlanePoint = null;
  }
  function hoverHeroPlane(plane, event) {
    if (event.pointerType === 'touch' || schemeChanging || plane.classList.contains('is-plane-active') || performance.now() < planeSwitchReadyAt) {
      cancelPlaneHover(); return;
    }
    // Ignore layout-generated enters at a stationary cursor. New intent needs
    // a small dwell, and changes during the cooldown are discarded, not queued.
    if (lastPlaneHoverPoint && Math.hypot(event.clientX - lastPlaneHoverPoint.x, event.clientY - lastPlaneHoverPoint.y) < 16) {
      cancelPlaneHover(); return;
    }
    const point = { x: event.clientX, y: event.clientY };
    if (pendingPlane === plane) { pendingPlanePoint = point; return; }
    cancelPlaneHover();
    pendingPlane = plane;
    pendingPlanePoint = point;
    planeHoverTimer = setTimeout(() => {
      const candidate = pendingPlane, hoverPoint = pendingPlanePoint;
      cancelPlaneHover();
      if (!candidate || schemeChanging || !candidate.matches(':hover') || performance.now() < planeSwitchReadyAt) return;
      lastPlaneHoverPoint = hoverPoint;
      planeSwitchReadyAt = performance.now() + planeCooldown;
      activateHeroPlane(candidate);
    }, planeHoverDelay);
  }
  heroPlanes.forEach(plane => {
    plane.addEventListener('pointerenter', event => hoverHeroPlane(plane, event));
    plane.addEventListener('focus', () => {
      cancelPlaneHover();
      if (!schemeChanging && !plane.classList.contains('is-plane-active')) {
        planeSwitchReadyAt = performance.now() + planeCooldown;
        activateHeroPlane(plane);
      }
    });
  });
  heroShowcase.addEventListener('pointermove', event => {
    const plane = event.target.closest('.hero-preview');
    if (plane && heroShowcase.contains(plane)) hoverHeroPlane(plane, event);
    else cancelPlaneHover();
  });
  const planeTravelTime = Math.max(...planeTimings.map(({ duration, delay }) => duration + delay));
  function schedulePlaneCycle(delay = planeHoldTime) {
    clearTimeout(planeCycleTimer);
    planeCycleTimer = null;
    if (schemeChanging || planeHovered || !planeVisible || !planeAssetsReady || document.querySelector('dialog[open]') || document.hidden || !motionOK()) return;
    planeCycleTimer = setTimeout(() => {
      const nextPlane = heroPlanes.find(plane => plane.dataset.planeRank === '2');
      activateHeroPlane(nextPlane);
      // Give each settled composition two full seconds before rotating again.
      schedulePlaneCycle(planeTravelTime + planeHoldTime);
    }, delay);
  }
  const planeVisibility = new IntersectionObserver(entries => {
    planeVisible = entries[0].isIntersecting;
    schedulePlaneCycle();
  });
  planeVisibility.observe(heroShowcase);
  // Decode the current live previews before beginning automatic rotation.
  const planeImages = [...hero.querySelectorAll('img')];
  Promise.allSettled(planeImages.map(image => image.decode())).then(() => {
    planeAssetsReady = true;
    schedulePlaneCycle();
  });
  heroShowcase.addEventListener('pointerenter', event => {
    if (event.pointerType === 'touch') return;
    planeHovered = true;
    schedulePlaneCycle();
  });
  heroShowcase.addEventListener('pointerleave', () => {
    planeHovered = false;
    cancelPlaneHover();
    lastPlaneHoverPoint = null;
    schedulePlaneCycle(Math.max(0, planeSwitchReadyAt - performance.now()) + planeHoldTime);
  });
  document.addEventListener('visibilitychange', () => schedulePlaneCycle());
  reducedMotion.addEventListener('change', () => schedulePlaneCycle());
  const schemeOptions = [...document.querySelectorAll('[name="hero-scheme"]')];
  function snapshotSchemeCard(plane) {
    const style = getComputedStyle(plane);
    return Object.fromEntries(['width', 'height', 'left', 'top', 'transform', 'transformOrigin', 'translate']
      .map(property => [property, style[property]]));
  }
  function snapshotSchemeScene() {
    const style = getComputedStyle(heroShowcase);
    return Object.fromEntries(['width', 'height', 'left', 'marginTop', 'clipPath']
      .map(property => [property, style[property]]));
  }
  function setHeroScheme(glass, updateUrl = false) {
    const nextStyle = glass ? 'glass' : 'classic';
    const changed = hero.dataset.heroStyle !== nextStyle;
    const animate = changed && !!hero.dataset.heroStyle && motionOK();
    // Capture the rendered state before cancelling any in-flight card or scheme motion.
    const previousCards = animate ? heroPlanes.map(snapshotSchemeCard) : null;
    const previousScene = animate ? snapshotSchemeScene() : null;
    const revision = ++schemeRevision;
    cancelPlaneHover();
    clearTimeout(planeCycleTimer);
    schemeMotions.forEach(motion => motion.cancel());
    schemeMotions = [];
    ++planeRevision;
    heroPlanes.forEach(plane => planeMotions.get(plane)?.cancel());
    hero.classList.remove('is-plane-switching');
    schemeChanging = animate;
    hero.classList.toggle('is-scheme-switching', animate);
    hero.dataset.heroStyle = nextStyle;
    schemeOptions.forEach(input => { input.checked = input.value === nextStyle; });
    if (updateUrl) {
      const url = new URL(location.href);
      if (glass) url.searchParams.set('scheme', '2');
      else url.searchParams.delete('scheme');
      history.replaceState(history.state, '', url);
    }
    if (animate) {
      // Layout, size, origin and angle travel together on one shared timeline.
      // Scheme changes never inherit the stagger used by portfolio rotation.
      const targetCards = heroPlanes.map(snapshotSchemeCard);
      const targetScene = snapshotSchemeScene();
      const timing = { duration: 850, easing: 'cubic-bezier(.22,.65,.28,1)' };
      schemeMotions = [
        heroShowcase.animate([previousScene, targetScene], timing),
        ...heroPlanes.map((plane, index) => plane.animate([previousCards[index], targetCards[index]], timing))
      ];
      Promise.allSettled(schemeMotions.map(motion => motion.finished)).then(() => {
        if (revision !== schemeRevision) return;
        schemeMotions = [];
        schemeChanging = false;
        hero.classList.remove('is-scheme-switching');
        planeSwitchReadyAt = performance.now() + planeHoverDelay;
        lastPlaneHoverPoint = null;
        schedulePlaneCycle();
      });
    } else {
      schedulePlaneCycle();
    }
  }
  setHeroScheme(new URLSearchParams(location.search).get('scheme') === '2');
  schemeOptions.forEach(input => input.addEventListener('change', () => {
    if (input.checked) setHeroScheme(input.value === 'glass', true);
  }));
  addEventListener('popstate', () => setHeroScheme(new URLSearchParams(location.search).get('scheme') === '2'));
  const featureCards = [...document.querySelectorAll('.feature')];
  let scheduled = false;
  const stackValues = new WeakMap();
  function updateScroll() {
    scheduled = false;
    // Read all geometry before writing styles, avoiding layout thrashing.
    const scrolled = heroTitle.getBoundingClientRect().bottom <= header.offsetHeight;
    const stackEnabled = desktop.matches && motionOK();
    const geometry = stackEnabled ? featureCards.map(card => ({
      top: card.getBoundingClientRect().top, height: card.offsetHeight
    })) : [];
    const overlaps = featureCards.map((card, i) => stackEnabled && geometry[i + 1]
      ? Math.max(0, Math.min(1, 1 - (geometry[i + 1].top - (106 + i * 9)) / geometry[i].height)) : 0);
    header.classList.toggle('is-scrolled', scrolled);
    featureCards.forEach((card, i) => {
      const overlap = Math.round(overlaps[i] * 1000) / 1000;
      if (stackValues.get(card) === overlap) return;
      stackValues.set(card, overlap);
      card.style.setProperty('--stack-scale', 1 - overlap * .045);
      card.style.setProperty('--stack-shade', overlap * .11);
    });
  }
  function scheduleScroll() { if (!scheduled) { scheduled = true; requestAnimationFrame(updateScroll); } }
  addEventListener('scroll', scheduleScroll, { passive: true });
  addEventListener('resize', scheduleScroll, { passive: true });
  reducedMotion.addEventListener('change', scheduleScroll);
  updateScroll();

  // Reveal at the point of reading; leave all content visible without JS or IO.
  if ('IntersectionObserver' in window && motionOK()) {
    const reveal = new IntersectionObserver(entries => entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('is-revealed');
      reveal.unobserve(entry.target);
    }), { threshold: .12 });
    document.querySelectorAll('.section-heading,.feature-copy,.small-feature,.workflow-steps li,.section-top,.experience-copy,.faq-intro').forEach((node, i) => {
      node.classList.add('scroll-reveal');
      node.style.setProperty('--reveal-delay', `${node.matches('.small-feature,.workflow-steps li') ? (i % 3) * 70 : 0}ms`);
      reveal.observe(node);
    });
  }

  // One FAQ at a time, with cancelable animations for rapid repeated clicks.
  const faqs = [...document.querySelectorAll('.faq-item')];
  const faqAnimations = new WeakMap();
  function setFaq(item, open) {
    const summary = item.querySelector('summary');
    const answer = item.querySelector('.faq-answer');
    const currentHeight = answer.getBoundingClientRect().height;
    const previous = faqAnimations.get(item);
    previous?.cancel();
    faqAnimations.delete(item);
    item.dataset.expanded = String(open);
    summary.setAttribute('aria-expanded', String(open));
    if (open) item.open = true;
    if (!motionOK() || !answer.animate) {
      item.open = open;
      answer.style.height = '';
      return;
    }
    if (!open && !item.open) return;
    answer.style.height = 'auto';
    const targetHeight = open ? answer.scrollHeight : 0;
    const animation = answer.animate([
      { height: `${currentHeight}px`, opacity: open ? .25 : 1 },
      { height: `${targetHeight}px`, opacity: open ? 1 : 0 }
    ], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'both' });
    faqAnimations.set(item, animation);
    animation.onfinish = () => {
      if (faqAnimations.get(item) !== animation) return;
      item.open = open;
      animation.cancel();
      answer.style.height = '';
      faqAnimations.delete(item);
    };
  }
  faqs.forEach(item => {
    const summary = item.querySelector('summary');
    summary.setAttribute('aria-expanded', String(item.open));
    item.dataset.expanded = String(item.open);
    summary.addEventListener('click', e => {
      e.preventDefault();
      const open = item.dataset.expanded !== 'true';
      if (open) faqs.forEach(other => { if (other !== item && other.dataset.expanded === 'true') setFaq(other, false); });
      setFaq(item, open);
    });
  });

})();
