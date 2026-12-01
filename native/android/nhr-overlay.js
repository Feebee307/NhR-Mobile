(() => {
  'use strict';
  if (window.__NHR_LOVABLE_COVER__) return;
  window.__NHR_LOVABLE_COVER__ = true;

  const ID = '__nhr_release_cover__';
  const LABEL = 'NhR  2.0.0 · Reworked Edition';
  let target = null;
  let cover = null;
  let raf = 0;
  let scanTimer = 0;
  let observer = null;
  let lastScanAt = 0;

  const allElements = () => {
    const found = [];
    const visit = root => {
      if (!root || !root.querySelectorAll) return;
      for (const el of root.querySelectorAll('*')) {
        found.push(el);
        if (el.shadowRoot) visit(el.shadowRoot);
      }
    };
    visit(document);
    return found;
  };

  function findBadge() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const candidates = [];
    for (const el of allElements()) {
      if (!el || el.id === ID || el.closest && el.closest('#' + ID)) continue;
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/edit\s+with/i.test(text) || !/lovable/i.test(text)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 90 || r.height < 24 || r.width > Math.min(520, vw * 0.9) || r.height > 120) continue;
      if (r.left < vw * 0.35 || r.top < vh * 0.45) continue;
      candidates.push({ el, area: r.width * r.height });
    }
    candidates.sort((a, b) => a.area - b.area);
    return candidates.length ? candidates[0].el : null;
  }

  function ensureCover() {
    if (cover && cover.isConnected) return;
    cover = document.getElementById(ID);
    if (!cover) {
      cover = document.createElement('div');
      cover.id = ID;
      cover.setAttribute('aria-hidden', 'true');
      cover.textContent = LABEL;
      cover.style.cssText = [
        'position:fixed',
        'display:flex',
        'align-items:center',
        'justify-content:center',
        'box-sizing:border-box',
        'padding:0 10px',
        'overflow:hidden',
        'white-space:nowrap',
        'border-radius:999px',
        'background:linear-gradient(180deg,#11151d 0%,#05070b 100%)',
        'border:1px solid rgba(75,158,255,.55)',
        'box-shadow:0 2px 10px rgba(0,0,0,.32),inset 0 0 10px rgba(25,112,255,.13)',
        'color:#eaf4ff',
        'font:600 10px/1.1 system-ui,-apple-system,Roboto,Arial,sans-serif',
        'letter-spacing:.15px',
        'text-overflow:clip',
        'pointer-events:none',
        'z-index:2147483647',
        'contain:layout paint style',
        'visibility:hidden'
      ].join(';');
      (document.body || document.documentElement).appendChild(cover);
    }
  }

  function sync() {
    if (!document.documentElement) return;
    if (!target || !target.isConnected) {
      if (Date.now() - lastScanAt > 600) {
        lastScanAt = Date.now();
        target = findBadge();
      }
    }
    if (!target) {
      if (cover) cover.style.visibility = 'hidden';
      raf = requestAnimationFrame(sync);
      return;
    }

    const r = target.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      if (cover) cover.style.visibility = 'hidden';
      raf = requestAnimationFrame(sync);
      return;
    }

    ensureCover();
    target.style.setProperty('visibility', 'hidden', 'important');
    cover.style.left = r.left + 'px';
    cover.style.top = r.top + 'px';
    cover.style.width = r.width + 'px';
    cover.style.height = r.height + 'px';
    cover.style.visibility = 'visible';
    raf = requestAnimationFrame(sync);
  }

  function rescan() {
    if (!target || !target.isConnected) {
      lastScanAt = Date.now();
      target = findBadge();
    }
    if (target) {
      ensureCover();
      sync();
    }
  }

  function start() {
    if (!document.body) {
      requestAnimationFrame(start);
      return;
    }
    ensureCover();
    observer = new MutationObserver(() => {
      if (!target || !target.isConnected) {
        clearTimeout(scanTimer);
        scanTimer = setTimeout(rescan, 120);
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('resize', rescan, { passive: true });
    window.addEventListener('orientationchange', rescan, { passive: true });
    window.addEventListener('pageshow', rescan, { passive: true });
    rescan();
    if (!raf) raf = requestAnimationFrame(sync);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();