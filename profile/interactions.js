const motion = matchMedia('(prefers-reduced-motion: reduce)');
const pointer = matchMedia('(hover: hover) and (pointer: fine)');

const menu = document.querySelector('.section-menu');
if (menu) {
  const index = document.querySelector('.desktop-nav');
  const position = document.querySelector('.chapter-position');
  const header = menu.closest('.site-header');
  const links = Array.from(index.querySelectorAll('[data-chapter-link]'));
  const sections = links.map((link) => document.getElementById(link.hash.slice(1)));
  let frame;
  let current;

  function updateChapter() {
    frame = undefined;
    const readingLine = header.getBoundingClientRect().bottom + 24;
    const visible = sections.findLastIndex((section) => section.getBoundingClientRect().top <= readingLine);
    if (visible === current) return;
    current = visible;
    const active = links[visible];
    position.textContent = active
      ? `${active.firstElementChild.textContent} · ${active.lastChild.textContent}`
      : '电子简历';
    for (const link of header.querySelectorAll('[data-chapter-link]')) {
      if (link.hash === active?.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }

  function scheduleChapterUpdate() {
    frame ??= requestAnimationFrame(updateChapter);
  }

  addEventListener('scroll', scheduleChapterUpdate, { passive: true });
  addEventListener('resize', scheduleChapterUpdate);
  addEventListener('pageshow', scheduleChapterUpdate);
  scheduleChapterUpdate();

  const summary = menu.querySelector('summary');
  menu.addEventListener('click', (event) => {
    if (!event.target.closest('a')) return;
    menu.open = false;
    summary.focus({ preventScroll: true });
  });
  document.addEventListener('pointerdown', (event) => {
    if (menu.open && !menu.contains(event.target)) menu.open = false;
  });
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu.open) return;
    menu.open = false;
    summary.focus({ preventScroll: true });
  });
}

const orbitStage = document.querySelector('[data-orbit-stage]');
if (orbitStage) {
  const idleSpeed = Math.PI * 2 / 90000;
  let lastAngle;
  let rotation = 0;
  let direction = 1;
  let pendingTurn = 0;
  let previousTime;
  let frame;
  let visible = false;

  const animateOrbit = (time) => {
    const elapsed = Math.min(time - (previousTime ?? time), 32);
    previousTime = time;
    const assistedTurn = pendingTurn * (1 - Math.exp(-elapsed / 65));
    pendingTurn -= assistedTurn;
    rotation += direction * idleSpeed * elapsed + assistedTurn;
    orbitStage.style.setProperty('--orbit-turn', `${rotation}rad`);
    frame = requestAnimationFrame(animateOrbit);
  };

  const syncOrbit = () => {
    if (visible && !motion.matches) {
      frame ??= requestAnimationFrame(animateOrbit);
    } else {
      cancelAnimationFrame(frame);
      frame = undefined;
      previousTime = undefined;
      lastAngle = undefined;
      pendingTurn = 0;
    }
  };

  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    syncOrbit();
  }).observe(orbitStage);

  const resetAngle = () => {
    lastAngle = undefined;
  };

  window.addEventListener('pointermove', (event) => {
    if (!visible || motion.matches || event.pointerType !== 'mouse') return;
    const { left, top, width, height } = orbitStage.getBoundingClientRect();
    const x = event.clientX - left - width / 2;
    const y = event.clientY - top - height / 2;
    const radius = Math.hypot(x, y) / width;
    if (radius < .13 || radius > 1.14) {
      resetAngle();
      return;
    }

    const angle = Math.atan2(y, x);
    if (lastAngle !== undefined) {
      const delta = angle - lastAngle;
      // Take the short path across the -π/π boundary.
      const movement = Math.atan2(Math.sin(delta), Math.cos(delta));
      if (Math.abs(movement) > .001) {
        const nextDirection = Math.sign(movement);
        if (nextDirection !== direction) pendingTurn = 0;
        direction = nextDirection;
        pendingTurn += movement * .4;
      }
    }
    lastAngle = angle;
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', resetAngle);
  motion.addEventListener('change', syncOrbit);
}

for (const button of document.querySelectorAll('[data-magnet]')) {
  const reset = () => { button.style.translate = ''; };
  button.addEventListener('pointermove', (event) => {
    if (motion.matches || !pointer.matches) return;
    const { left, top, width, height } = button.getBoundingClientRect();
    const x = (event.clientX - left - width / 2) * .085;
    const y = (event.clientY - top - height / 2) * .13;
    button.style.translate = x + 'px ' + y + 'px';
  });
  button.addEventListener('pointerleave', reset);
  motion.addEventListener('change', reset);
  pointer.addEventListener('change', reset);
}

if ('IntersectionObserver' in window && !motion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('in-view');
      observer.unobserve(entry.target);
    }
  }, { threshold: .25 });
  for (const element of document.querySelectorAll('.section-head, .classroom-photo, [data-chapter-image]')) observer.observe(element);
}

const preview = document.querySelector('.preview');
const floating = document.querySelector('.float-preview');
const hideFloat = () => { if (floating) floating.hidden = true; };

if (typeof preview?.showModal === 'function') {
  const previewImage = preview.querySelector('img');
  const closeButton = preview.querySelector('button');
  let trigger;
  document.addEventListener('click', (event) => {
    const link = event.target.closest('[data-preview]');
    if (!link || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
    event.preventDefault();
    trigger = link;
    const imageAlt = link.querySelector('img')?.alt;
    const label = link.dataset.previewLabel || imageAlt || link.textContent.trim();
    previewImage.src = link.href;
    previewImage.alt = imageAlt || label;
    preview.querySelector('h2').textContent = label;
    hideFloat();
    preview.showModal();
    closeButton.focus();
  });
  closeButton.addEventListener('click', () => preview.close());
  preview.addEventListener('close', () => {
    trigger?.focus({ preventScroll: true });
    trigger = undefined;
  });
  preview.addEventListener('click', (event) => {
    if (event.target !== preview) return;
    const box = preview.getBoundingClientRect();
    if (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom) preview.close();
  });
}

if (floating) {
  const floatingImage = floating.querySelector('img');
  for (const item of document.querySelectorAll('[data-float]')) {
    item.addEventListener('pointermove', (event) => {
      if (!pointer.matches || motion.matches || preview?.open) return;
      if (floatingImage.getAttribute('src') !== item.dataset.float) floatingImage.src = item.dataset.float;
      floating.classList.toggle('float-proof', item.hasAttribute('data-float-proof'));
      floating.hidden = false;
      const { width, height } = floating.getBoundingClientRect();
      const x = event.clientX + width + 30 <= innerWidth
        ? event.clientX + 18
        : Math.max(12, event.clientX - width - 18);
      const y = Math.min(Math.max(12, event.clientY - height * .48), innerHeight - height - 12);
      floating.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
    });
    item.addEventListener('pointerleave', hideFloat);
  }
  addEventListener('scroll', hideFloat, { passive: true });
  pointer.addEventListener('change', hideFloat);
  motion.addEventListener('change', hideFloat);
}

const gallery = document.querySelector('.gallery-grid');
if (gallery) {
  const controls = document.querySelector('.gallery-controls');
  let wheelFrame = 0;
  let wheelTarget = 0;
  let lastWheelFrame = 0;

  function stopWheel() {
    cancelAnimationFrame(wheelFrame);
    wheelFrame = 0;
  }

  function easeWheel(time) {
    const current = gallery.scrollLeft;
    const distance = wheelTarget - current;
    if (Math.abs(distance) < 1 || motion.matches) {
      gallery.scrollLeft = wheelTarget;
      wheelFrame = 0;
      return;
    }
    const elapsed = lastWheelFrame ? time - lastWheelFrame : 16;
    lastWheelFrame = time;
    const step = Math.max(1, Math.abs(distance) * (1 - Math.exp(-elapsed / 55)));
    gallery.scrollLeft = current + Math.sign(distance) * step;
    wheelFrame = requestAnimationFrame(easeWheel);
  }

  controls.hidden = false;
  if ('IntersectionObserver' in window) {
    const preload = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      for (const image of gallery.querySelectorAll('img')) image.loading = 'eager';
      preload.disconnect();
    }, { rootMargin: '500px' });
    preload.observe(gallery);
  }
  controls.addEventListener('click', (event) => {
    const button = event.target.closest('[data-gallery-step]');
    if (!button) return;
    stopWheel();
    gallery.scrollBy({
      left: gallery.clientWidth * .86 * Number(button.dataset.galleryStep),
      behavior: motion.matches ? 'instant' : 'smooth',
    });
  });
  gallery.closest('#gallery').addEventListener('wheel', (event) => {
    if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) ||
        gallery.scrollWidth <= gallery.clientWidth) return;
    event.preventDefault();
    const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? gallery.clientWidth : 1;
    const start = wheelFrame ? wheelTarget : gallery.scrollLeft;
    wheelTarget = Math.max(0, Math.min(gallery.scrollWidth - gallery.clientWidth, start + event.deltaY * factor));
    if (motion.matches) {
      stopWheel();
      gallery.scrollLeft = wheelTarget;
    } else if (!wheelFrame) {
      lastWheelFrame = 0;
      wheelFrame = requestAnimationFrame(easeWheel);
    }
  }, { passive: false });
  gallery.addEventListener('pointerdown', stopWheel);
  gallery.addEventListener('keydown', stopWheel);
}

const player = document.querySelector('.course-player');
if (player) {
const launchCourse = player.querySelector('.launch-course');
const unloadCourse = player.querySelector('.unload-course');
const poster = player.querySelector('.player-poster');
let frame;
launchCourse.hidden = false;

launchCourse.addEventListener('click', () => {
  frame = document.createElement('iframe');
  frame.className = 'course-frame';
  frame.title = '二分查找原课件';
  frame.setAttribute('sandbox', 'allow-scripts');
  frame.allowFullscreen = true;
  frame.referrerPolicy = 'no-referrer';
  frame.src = player.dataset.source;
  poster.after(frame);
  poster.hidden = true;
  unloadCourse.hidden = false;
  unloadCourse.focus({ preventScroll: true });
});

unloadCourse.addEventListener('click', () => {
  frame.remove();
  frame = undefined;
  poster.hidden = false;
  unloadCourse.hidden = true;
  launchCourse.focus({ preventScroll: true });
});
}
