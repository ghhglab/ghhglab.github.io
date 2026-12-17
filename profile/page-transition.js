const pageMotion = matchMedia('(prefers-reduced-motion: reduce)');
const arrivalKey = 'portfolio-page-arrival';
let pendingArrival = false;
try {
  const raw = sessionStorage.getItem(arrivalKey);
  sessionStorage.removeItem(arrivalKey);
  if (raw) {
    const { path, time, fromPortfolio, animate } = JSON.parse(raw);
    if (path === location.pathname && Date.now() - time < 8000) {
      pendingArrival = animate !== false;
      if (fromPortfolio && history.length > 1) {
        history.replaceState({ ...history.state, portfolioResume: true }, '');
      }
    }
  }
} catch {
  // Navigation remains native when storage is unavailable.
}
if (pendingArrival && !pageMotion.matches) document.documentElement.dataset.pageArrival = 'fallback';

document.addEventListener('click', (event) => {
  if (event.defaultPrevented || event.button !== 0 ||
      event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
  const link = event.target.closest('a[href]');
  if (!link || link.target || link.hasAttribute('download')) return;
  const target = new URL(link.href);
  if (target.origin !== location.origin || target.pathname === location.pathname) return;
  const entersResume = target.pathname.endsWith('/resume.html');
  const returnsToPortfolio = link.classList.contains('portfolio-back');
  if (!entersResume && !returnsToPortfolio) return;

  const animate = !pageMotion.matches;
  if (entersResume || animate) {
    try {
      sessionStorage.setItem(arrivalKey, JSON.stringify({
        path: target.pathname, time: Date.now(), fromPortfolio: entersResume, animate,
      }));
    } catch {
      // The existing link owns navigation.
    }
  }
  if (returnsToPortfolio && history.state?.portfolioResume) {
    event.preventDefault();
    history.back();
  }
});

function revealPage(event) {
  const transition = event.viewTransition;
  transition?.ready.catch(() => {});
  if (pageMotion.matches) {
    transition?.skipTransition();
    return;
  }
  if (transition || pendingArrival) {
    document.documentElement.dataset.pageArrival = transition ? 'native' : 'fallback';
  }
  pendingArrival = false;
}
addEventListener('pagereveal', revealPage);
addEventListener('pageswap', (event) => event.viewTransition?.ready.catch(() => {}));
