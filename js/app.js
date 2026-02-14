// Quran Reader - Offline RTL Flipbook (no external libs)
//
// Controls:
// - Click LEFT = Forward (next page)
// - Click RIGHT = Back (previous page)
// - Keyboard: ← Forward, → Back

(() => {
  const TOTAL_PAGES = 74;
  const PAGE_PREFIX = 'assets/pages/page';
  const PAGE_SUFFIX = '.webp';

  const card = document.getElementById('card');
  const stage = document.getElementById('stage');

  const frontImg = document.getElementById('frontImg');
  const backImg  = document.getElementById('backImg');
  const frontLabel = document.getElementById('frontLabel');
  const backLabel  = document.getElementById('backLabel');

  const status = document.getElementById('status');

  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const pageInput = document.getElementById('pageInput');
  const goBtn = document.getElementById('goBtn');

  const tapZones = document.getElementById('tapZones');
  const leftZone = tapZones.querySelector('.zone-left');
  const rightZone = tapZones.querySelector('.zone-right');

  let current = 1;
  let isAnimating = false;

  function clamp(n) {
    return Math.max(1, Math.min(TOTAL_PAGES, n));
  }

  function pageUrl(n) {
    const s = String(n).padStart(3, '0');
    return `${PAGE_PREFIX}${s}${PAGE_SUFFIX}`;
  }

  function setDisabled(disabled) {
    prevBtn.disabled = disabled || current <= 1;
    nextBtn.disabled = disabled || current >= TOTAL_PAGES;
    goBtn.disabled = disabled;
    pageInput.disabled = disabled;
  }

  function setStatus(text) {
    status.textContent = text;
  }

  function preload(n) {
    if (n < 1 || n > TOTAL_PAGES) return;
    const img = new Image();
    img.src = pageUrl(n);
  }

  function updateFront() {
    frontImg.src = pageUrl(current);
    frontLabel.textContent = `Page ${current} / ${TOTAL_PAGES}`;
    pageInput.value = String(current);
    setStatus(`Ready • Page ${current} / ${TOTAL_PAGES}`);
    setDisabled(false);

    // preload neighbors for snappy flips
    preload(current + 1);
    preload(current - 1);
  }

  async function ensureImageLoads(imgEl, url) {
    return new Promise((resolve, reject) => {
      const tmp = new Image();
      tmp.onload = () => resolve(true);
      tmp.onerror = () => reject(new Error('Image failed to load: ' + url));
      tmp.src = url;
    });
  }

  async function flipTo(target, dir) {
    if (isAnimating) return;
    target = clamp(target);
    if (target === current) return;

    isAnimating = true;
    setDisabled(true);
    setStatus('Flipping…');

    const nextUrl = pageUrl(target);
    backImg.src = nextUrl;
    backLabel.textContent = `Page ${target} / ${TOTAL_PAGES}`;

    // Set flip origin and direction
    // For RTL "forward", we flip from the LEFT edge.
    card.style.transformOrigin = (dir < 0) ? 'left center' : 'right center';

    try {
      await ensureImageLoads(backImg, nextUrl);
    } catch (e) {
      console.error(e);
      setStatus('Failed to load page image. Make sure assets/pages exist.');
      isAnimating = false;
      setDisabled(false);
      return;
    }

    // Trigger animation
    const angle = 180 * dir; // dir = -1 forward, +1 back
    card.style.transform = `rotateY(${angle}deg)`;

    const onDone = () => {
      card.removeEventListener('transitionend', onDone);

      // Update current page + reset transform
      current = target;
      card.style.transition = 'none';
      card.style.transform = 'rotateY(0deg)';

      // Swap front to the new page
      frontImg.src = nextUrl;
      frontLabel.textContent = `Page ${current} / ${TOTAL_PAGES}`;
      pageInput.value = String(current);

      // clear back to avoid flash on some GPUs
      backImg.removeAttribute('src');

      // force reflow then restore transition
      void card.offsetHeight;
      card.style.transition = '';

      isAnimating = false;
      setDisabled(false);
      setStatus(`Ready • Page ${current} / ${TOTAL_PAGES}`);

      preload(current + 1);
      preload(current - 1);
    };

    card.addEventListener('transitionend', onDone);
  }

  function next() {
    if (current >= TOTAL_PAGES) return;
    // Forward in RTL: click LEFT, ArrowLeft
    flipTo(current + 1, -1);
  }

  function prev() {
    if (current <= 1) return;
    flipTo(current - 1, +1);
  }

  // Tap zones: LEFT half = forward, RIGHT half = back
  leftZone.addEventListener('click', (e) => {
    e.preventDefault();
    next();
  });
  rightZone.addEventListener('click', (e) => {
    e.preventDefault();
    prev();
  });

  // Buttons
  nextBtn.addEventListener('click', next);
  prevBtn.addEventListener('click', prev);

  // Keyboard: ← forward, → back (RTL)
  window.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') next();
    if (e.key === 'ArrowRight') prev();
  });

  // Go to page
  goBtn.addEventListener('click', () => {
    const n = clamp(parseInt(pageInput.value || '1', 10));
    const dir = (n > current) ? -1 : +1;
    flipTo(n, dir);
  });
  pageInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') goBtn.click();
  });

  // Support URL param ?page=12
  function getInitialPage() {
    const params = new URLSearchParams(window.location.search);
    const p = parseInt(params.get('page') || '1', 10);
    if (Number.isFinite(p)) return clamp(p);
    return 1;
  }

  // Basic swipe (mobile)
  let touchStartX = null;
  stage.addEventListener('touchstart', (e) => {
    if (!e.touches || e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
  }, { passive: true });

  stage.addEventListener('touchend', (e) => {
    if (touchStartX === null) return;
    const endX = (e.changedTouches && e.changedTouches[0]) ? e.changedTouches[0].clientX : touchStartX;
    const dx = endX - touchStartX;
    touchStartX = null;

    // swipe left-to-right = forward in RTL (like pulling page)
    if (dx > 60) next();
    if (dx < -60) prev();
  }, { passive: true });

  // Init
  setStatus('Loading…');
  setDisabled(true);
  current = getInitialPage();
  updateFront();
})();
