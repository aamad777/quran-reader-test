# RTL Flipbook (PDF -> 3D Page Flip)

This is a small **static web app** that renders your PDF pages using **PDF.js** and shows them with a **3D page flip** effect using **Turn.js**.

## Features
- ✅ 3D page flip
- ✅ **Right-to-left** book layout (`dir="rtl"` + Turn.js direction)
- ✅ **Click LEFT = forward**, click RIGHT = back
- ✅ Keyboard: **← forward**, **→ back**
- ✅ Lazy rendering for better performance

## How to run (local)
You must run it from a local web server (PDF.js will not work reliably with `file://` due to browser security).

From the folder that contains `index.html`:

```bash
python3 -m http.server 8091
```

Then open:
`http://localhost:8091`

(Port **8091** is used to avoid common ports like 80/8080.)

## Replace the PDF
Put your PDF inside `assets/` and name it `book.pdf` (or change `PDF_URL` in `js/app.js`).

## Notes
- The libraries are loaded from CDN:
  - jQuery
  - Turn.js
  - PDF.js + PDF.worker
If you want to use it fully offline, download those files locally and update the `<script>` tags + `workerSrc`.

