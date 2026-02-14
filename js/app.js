/* global pdfjsLib, $ */

(() => {
  const PDF_URL = 'assets/book.pdf';

  // IMPORTANT: worker version must match pdf.js version.
  pdfjsLib.GlobalWorkerOptions.workerSrc =
    'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.6.347/pdf.worker.min.js';

  const $flipbook = $('#flipbook');
  const loader = document.getElementById('loader');
  const loaderText = document.getElementById('loaderText');
  const pageIndicator = document.getElementById('pageIndicator');

  const rendered = new Set(); // page numbers (1-based)
  let pdfDoc = null;
  let numPages = 0;

  function showLoader(text) {
    loaderText.textContent = text || 'Loading…';
    loader.style.display = 'grid';
  }
  function hideLoader() {
    loader.style.display = 'none';
  }

  function currentBookSize() {
    // Turn.js expects total book width + height (not per-page width)
    const rect = $flipbook[0].getBoundingClientRect();
    return { w: Math.max(320, rect.width), h: Math.max(420, rect.height) };
  }

  async function renderPage(pageNum) {
    if (rendered.has(pageNum)) return;

    const pageDiv = document.querySelector(`.page[data-page="${pageNum}"]`);
    if (!pageDiv) return;

    const canvas = pageDiv.querySelector('canvas');
    const ctx = canvas.getContext('2d', { alpha: false });

    const page = await pdfDoc.getPage(pageNum);

    // Render at decent resolution (devicePixelRatio aware)
    const dpr = window.devicePixelRatio || 1;
    const { h } = currentBookSize();
    const desiredHeightPx = Math.floor(h * dpr); // render roughly at book height

    const vp1 = page.getViewport({ scale: 1 });
    const scale = desiredHeightPx / vp1.height;
    const viewport = page.getViewport({ scale });

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    // Clear + render
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    rendered.add(pageNum);
  }

  function makePages(total) {
    // Create all page containers up-front (lazy render canvases as user flips)
    const frag = document.createDocumentFragment();

    for (let i = 1; i <= total; i++) {
      const page = document.createElement('div');
      page.className = 'page';
      page.dataset.page = String(i);

      const inner = document.createElement('div');
      inner.className = 'page-inner';

      const canvas = document.createElement('canvas');
      canvas.setAttribute('aria-label', `PDF page ${i}`);

      inner.appendChild(canvas);

      const label = document.createElement('div');
      label.className = 'pageno';
      label.textContent = `Page ${i}`;

      page.appendChild(inner);
      page.appendChild(label);

      frag.appendChild(page);
    }

    $flipbook.empty().append(frag);
  }

  function initTurn() {
    const { w, h } = currentBookSize();

    // NOTE: Turn.js supports RTL via option/dir/CSS. We set all three.
    // Option reference: turnjs docs show direction: "rtl".
    $flipbook.turn({
      width: w,
      height: h,
      autoCenter: true,
      display: 'double',
      acceleration: true,
      gradients: true,
      direction: 'rtl' // if unsupported in your build, dir="rtl" + CSS still helps
    });

    // Keep it responsive
    window.addEventListener('resize', () => {
      const { w: nw, h: nh } = currentBookSize();
      try { $flipbook.turn('size', nw, nh); } catch (e) {}
      // Re-render current spread at new size for sharper view
      const p = $flipbook.turn('page');
      renderAround(p);
    });
  }

  async function renderAround(currentPage) {
    // Render current spread + neighbors
    const targets = new Set([
      currentPage,
      currentPage + 1,
      currentPage - 1,
      currentPage + 2,
      currentPage - 2,
    ]);

    const safe = [...targets].filter(p => p >= 1 && p <= numPages);
    // Render sequentially to keep memory stable
    for (const p of safe) {
      await renderPage(p);
    }
  }

  function wireNavigation() {
    // Click behavior requested:
    // - Click LEFT side -> move FORWARD (next page)
    // - Click RIGHT side -> move BACK (previous page)
    // (Works well for RTL reading.)
    $flipbook.on('click', function (e) {
      const rect = this.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const isLeftHalf = x < rect.width / 2;

      if (isLeftHalf) {
        $(this).turn('next');
      } else {
        $(this).turn('previous');
      }
    });

    // Keyboard (← forward, → back) to match RTL reading
    window.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') $flipbook.turn('next');
      if (e.key === 'ArrowRight') $flipbook.turn('previous');
    });

    // Update indicator + lazy render
    $flipbook.on('turning', function (event, page) {
      pageIndicator.textContent = `Page ${page} / ${numPages}`;
    });

    $flipbook.on('turned', async function (event, page) {
      await renderAround(page);
    });
  }

  async function main() {
    showLoader('Loading PDF…');

    pdfDoc = await pdfjsLib.getDocument(PDF_URL).promise;
    numPages = pdfDoc.numPages;

    showLoader(`Preparing pages (1/${numPages})…`);
    makePages(numPages);

    // init book
    initTurn();
    wireNavigation();

    // start at page 1 (on the right in RTL)
    $flipbook.turn('page', 1);
    pageIndicator.textContent = `Page 1 / ${numPages}`;

    showLoader('Rendering first pages…');
    await renderAround(1);

    hideLoader();
  }

  main().catch((err) => {
    console.error(err);
    showLoader('Failed to load. Make sure you run via a local web server (not file://).');
  });
})();
