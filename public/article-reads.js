(function () {
  'use strict';
  const measured = new Set();
  let stop = () => {};

  function track(elements) {
    stop();
    if (!elements.length || !window.IntersectionObserver) return;
    const visible = new Map();
    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) visible.delete(target);
        else if (!visible.has(target)) visible.set(target, null);
      }
    });
    const key = ({ dataset }) => JSON.stringify([dataset.readEdition, dataset.readStation]);
    for (const element of elements) {
      if (!measured.has(key(element))) observer.observe(element);
    }

    function reset() {
      for (const element of visible.keys()) visible.set(element, null);
    }
    document.addEventListener('visibilitychange', reset);
    const timer = setInterval(() => {
      if (!visible.size) return;
      if (document.visibilityState !== 'visible' ||
          document.querySelector('dialog[open], #zoom:not([hidden]), [aria-modal="true"]:not([hidden])')) {
        reset();
        return;
      }
      const now = performance.now();
      for (const [element, since] of visible) {
        const rect = element.getBoundingClientRect();
        const height = Math.min(rect.bottom, innerHeight) - Math.max(rect.top, 0);
        if (!rect.height || height < Math.min(rect.height, innerHeight) / 2) {
          visible.set(element, null);
          continue;
        }
        if (since === null) {
          visible.set(element, now);
          continue;
        }
        if (now - since < 8000) continue;
        measured.add(key(element));
        observer.unobserve(element);
        visible.delete(element);
        fetch('/api/article-reads', {
          method: 'POST',
          credentials: 'omit',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ edition: element.dataset.readEdition, station: element.dataset.readStation }),
        }).catch(() => {});
      }
    }, 250);
    stop = () => {
      observer.disconnect();
      clearInterval(timer);
      document.removeEventListener('visibilitychange', reset);
    };
  }

  window.HJArticleReads = { track };
  const article = document.querySelector('.hj-article-content[data-read-station]');
  if (article) track([article]);
})();
