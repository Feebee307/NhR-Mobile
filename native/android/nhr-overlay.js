(() => {
  'use strict';
  if (window.__NHR_LOVABLE_COVER__) return;
  window.__NHR_LOVABLE_COVER__ = true;

  const ID = '__nhr_release_cover__';
  const LABEL = 'NhR · Version 1.8.0\nREBRANDING';
  const COVER_WIDTH = 176;
  const COVER_HEIGHT = 40;
  const STYLE_ID = '__nhr_digital_frame_styles__';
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

  function ensureFrameStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${ID} .__nhr_digital_frame {
        position:absolute; inset:0; z-index:0; box-sizing:border-box;
        border:2px solid rgba(64,151,255,1); border-radius:inherit;
        pointer-events:none; overflow:hidden;
        box-shadow:0 0 7px rgba(0,105,255,.68),0 0 16px rgba(0,73,210,.34),
          inset 0 0 9px rgba(20,91,220,.28);
        animation:nhr-frame-pulse 2.6s ease-in-out infinite;
      }
      #${ID} .__nhr_digital_frame::before {
        content:""; position:absolute; top:-35%; bottom:-35%; left:-42%;
        width:30%; transform:skewX(-22deg);
        background:linear-gradient(90deg,transparent,rgba(74,157,255,.08),
          rgba(102,190,255,.9),rgba(74,157,255,.08),transparent);
        filter:blur(1px);
        animation:nhr-frame-scan 3.4s cubic-bezier(.45,0,.35,1) infinite;
      }
      #${ID} .__nhr_digital_frame::after {
        content:""; position:absolute; inset:4px; border:1px solid rgba(65,145,255,.58);
        border-radius:inherit; pointer-events:none; opacity:.72;
        background:repeating-linear-gradient(90deg,transparent 0 19px,
          rgba(42,119,255,.08) 20px,transparent 21px 36px);
      }
      #${ID} .__nhr_cover_label {
        position:relative; z-index:1; display:block; width:100%;
        color:#eaf4ff; text-align:center; white-space:pre-line;
        font:650 8.5px/1.15 system-ui,-apple-system,Roboto,Arial,sans-serif;
        letter-spacing:.15px; pointer-events:none;
      }
      @keyframes nhr-frame-pulse {
        0%,100% { border-color:rgba(34,103,225,.78); box-shadow:
          0 0 5px rgba(0,91,220,.48),0 0 12px rgba(0,65,190,.24),
          inset 0 0 7px rgba(20,81,205,.2); }
        50% { border-color:rgba(83,166,255,1); box-shadow:
          0 0 9px rgba(0,133,255,.82),0 0 21px rgba(0,82,230,.46),
          inset 0 0 12px rgba(35,111,255,.36); }
      }
      @keyframes nhr-frame-scan {
        0%,12% { left:-42%; opacity:0; }
        22% { opacity:1; }
        68% { opacity:.82; }
        88%,100% { left:118%; opacity:0; }
      }
      @media (prefers-reduced-motion:reduce) {
        #${ID} .__nhr_digital_frame,
        #${ID} .__nhr_digital_frame::before { animation:none !important; }
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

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

  function getVersionLabel() {
    const info = window.__NHR_VERSION_INFO__;
    if (info && info.version && info.release) {
      return 'NhR · Version ' + info.version + '\\n' + info.release;
    }
    return 'NhR · Version 1.8.6\\nREBRANDING';
  }

  function updateVersionLabel() {
    const label = cover && cover.querySelector('.__nhr_cover_label');
    if (label) label.textContent = getVersionLabel();
  }

  window.__NHR_UPDATE_VERSION__ = updateVersionLabel;

  function ensureCover() {
    if (cover && cover.isConnected) return;
    cover = document.getElementById(ID);
    if (!cover) {
      ensureFrameStyles();
      cover = document.createElement('div');
      cover.id = ID;
      cover.setAttribute('aria-hidden', 'true');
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
        'border:2px solid rgba(64,151,255,.92)',
        'box-shadow:0 2px 12px rgba(0,0,0,.42),inset 0 0 12px rgba(25,112,255,.18)',
        'color:#eaf4ff',
        'font:650 8.5px/1.15 system-ui,-apple-system,Roboto,Arial,sans-serif',
        'letter-spacing:.15px',
        'pointer-events:none',
        'z-index:2147483647',
        'contain:layout paint style',
        'isolation:isolate',
        'visibility:visible'
      ].join(';');

      const frame = document.createElement('span');
      frame.className = '__nhr_digital_frame';
      frame.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span');
      label.className = '__nhr_cover_label';
      label.textContent = getVersionLabel();
      cover.append(frame, label);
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
    const top = Math.max(0, r.top - 1);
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
