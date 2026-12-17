const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
const hero = document.querySelector('.hero');
const works = document.querySelector('.works');
const scrollScenes = [hero, works].filter(Boolean);
const active = new Set(scrollScenes);
const clamp = (number) => Math.max(0, Math.min(1, number));
let scrollFrame = 0;

function paintScroll() {
  scrollFrame = 0;
  if (reduced.matches || document.hidden) return;
  if (active.has(hero)) {
    const { top, height } = hero.getBoundingClientRect();
    const distance = clamp(-top / height);
    hero.style.setProperty('--portrait-offset', `${distance * 85}px`);
    hero.style.setProperty('--name-offset', `${distance * 9}vw`);
  }
  if (active.has(works)) {
    const { top, height } = works.getBoundingClientRect();
    const progress = clamp((innerHeight * .86 - top) / (height * .73));
    works.style.setProperty('--section-progress', progress.toFixed(3));
  }
}

function requestScrollPaint() {
  if (!scrollFrame && active.size && !reduced.matches && !document.hidden) {
    scrollFrame = requestAnimationFrame(paintScroll);
  }
}

if (scrollScenes.length && 'IntersectionObserver' in window) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) active.add(entry.target);
      else active.delete(entry.target);
    }
    requestScrollPaint();
  }, { rootMargin: '80px' });
  scrollScenes.forEach((field) => observer.observe(field));
}
addEventListener('scroll', requestScrollPaint, { passive: true });
addEventListener('resize', requestScrollPaint);
addEventListener('pageshow', requestScrollPaint);
document.addEventListener('visibilitychange', requestScrollPaint);
reduced.addEventListener('change', requestScrollPaint);
requestScrollPaint();

const lightViewport = document.createElement('div');
lightViewport.className = 'light-viewport';
lightViewport.setAttribute('aria-hidden', 'true');
const light = document.createElement('div');
light.className = 'light-field';
lightViewport.append(light);

const preview = document.querySelector('.preview');
let lightTarget;
let pointerPosition;
let lightFrame = 0;

function clearLight() {
  lightTarget?.classList.remove('light-active');
  lightTarget = undefined;
}

function paintLight() {
  lightFrame = 0;
  const { x, y } = pointerPosition;
  const target = document.elementFromPoint(x, y)?.closest('[data-light-field]');
  if (!target || preview?.open) {
    clearLight();
    return;
  }
  const box = target.getBoundingClientRect();
  light.style.translate = `${x - box.left}px ${y - box.top}px`;
  if (lightTarget !== target) {
    clearLight();
    lightTarget = target;
    target.append(lightViewport);
    target.classList.add('light-active');
  }
}

function requestLightPaint() {
  if (!lightFrame && pointerPosition && !reduced.matches && finePointer.matches && !document.hidden) {
    lightFrame = requestAnimationFrame(paintLight);
  }
}

function resetLight() {
  cancelAnimationFrame(lightFrame);
  lightFrame = 0;
  pointerPosition = undefined;
  clearLight();
}

document.addEventListener('pointermove', (event) => {
  if (reduced.matches || !finePointer.matches || event.pointerType === 'touch') return;
  pointerPosition = { x: event.clientX, y: event.clientY };
  requestLightPaint();
}, { passive: true });
document.documentElement.addEventListener('pointerleave', resetLight);
addEventListener('scroll', requestLightPaint, { passive: true });
addEventListener('resize', requestLightPaint);
addEventListener('blur', resetLight);
document.addEventListener('visibilitychange', resetLight);
reduced.addEventListener('change', resetLight);
finePointer.addEventListener('change', resetLight);
