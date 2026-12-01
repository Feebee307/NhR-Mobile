(() => {
  'use strict';
  if (window.__NHR_LOVABLE_COVER__) return;
  window.__NHR_LOVABLE_COVER__ = true;

  const ID = '__nhr_release_cover__';
  const LABEL = 'NhR · Version 1.7.6\nKI Zeugnis Scan';
  const COVER_WIDTH = 176;
  const COVER_HEIGHT = 40;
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
      if (!el || el.id === ID || (el.closest && el.closest('#' + ID))) continue;
      const text = (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
      if (!/^edit\s+with\s+lovable$/i.test(text)) continue;
      const r = el.getBoundingClientRect();
      if (r.width < 70 || r.height < 20 || r.width > Math.min(520, vw * 0.9) || r.height > 120) continue;
      if (r.left < vw * 0.30 || r.top < vh * 0.45) continue;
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
        'width:' + COVER_WIDTH + 'px',
        'height:' + COVER_HEIGHT + 'px',
        'padding:0 12px',
        'overflow:visible',
        'white-space:pre-line',
        'text-align:center',
        'line-height:1.2',
        'border-radius:14px',
        'background:linear-gradient(180deg,#111a29 0%,#05070d 100%)',
        'border:1px solid rgba(75,158,255,.72)',
        'box-shadow:0 2px 12px rgba(0,0,0,.42),inset 0 0 12px rgba(25,112,255,.18)',
        'color:#eaf4ff',
        'font:650 8.5px/1.15 system-ui,-apple-system,Roboto,Arial,sans-serif',
        'letter-spacing:.15px',
        'pointer-events:none',
        'z-index:2147483647',
        'contain:layout paint style',
        'visibility:visible'
      ].join(';');
      (document.body || document.documentElement).appendChild(cover);
    }
  }

  function positionFallback() {
    ensureCover();
    cover.style.left = Math.max(0, window.innerWidth - COVER_WIDTH + 4) + 'px';
    cover.style.top = Math.max(0, window.innerHeight - COVER_HEIGHT + 4) + 'px';
    cover.style.width = COVER_WIDTH + 'px';
    cover.style.height = COVER_HEIGHT + 'px';
    cover.style.visibility = 'visible';
  }

  function sync() {
    if (!document.documentElement) return;
    if (!target || !target.isConnected) {
      target = null;
      if (Date.now() - lastScanAt > 450) {
        lastScanAt = Date.now();
        target = findBadge();
      }
    }

    ensureCover();
    if (!target) {
      positionFallback();
      raf = requestAnimationFrame(sync);
      return;
    }

    const r = target.getBoundingClientRect();
    if (r.width <= 0 || r.height <= 0) {
      target = null;
      positionFallback();
      raf = requestAnimationFrame(sync);
      return;
    }

    const shape = window.getComputedStyle(target);
    target.style.setProperty('visibility', 'hidden', 'important');

    // Keep the Lovable badge's real silhouette and slightly overscan its
    // lower-right edge so no original corner can remain visible underneath.
    const width = Math.max(COVER_WIDTH, r.width + 8);
    const height = Math.max(COVER_HEIGHT, r.height + 8);
    const left = Math.max(0, r.left + 2);
    const top = Math.max(0, r.top + 2);
    cover.style.left = left + 'px';
    cover.style.top = top + 'px';
    cover.style.width = width + 'px';
    cover.style.height = height + 'px';
    cover.style.borderTopLeftRadius = shape.borderTopLeftRadius;
    cover.style.borderTopRightRadius = shape.borderTopRightRadius;
    cover.style.borderBottomRightRadius = shape.borderBottomRightRadius;
    cover.style.borderBottomLeftRadius = shape.borderBottomLeftRadius;
    cover.style.visibility = 'visible';
    raf = requestAnimationFrame(sync);
  }

  function rescan() {
    target = findBadge();
    ensureCover();
    sync();
  }

  function start() {
    if (!document.body) {
      requestAnimationFrame(start);
      return;
    }
    ensureCover();
    positionFallback();
    observer = new MutationObserver(() => {
      if (!target || !target.isConnected) {
        clearTimeout(scanTimer);
        scanTimer = setTimeout(rescan, 100);
      }
    });
    observer.observe(document.documentElement, { childList: true, subtree: true });
    window.addEventListener('resize', rescan, { passive: true });
    window.addEventListener('orientationchange', rescan, { passive: true });
    window.addEventListener('pageshow', rescan, { passive: true });
    window.addEventListener('load', rescan, { once: true });
    rescan();
    if (!raf) raf = requestAnimationFrame(sync);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();