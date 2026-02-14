# Quran Reader (Offline RTL Flipbook)

This is a **self-contained** static web app:
- ✅ **No CDN**
- ✅ Works on corporate networks (no internet needed)
- ✅ 3D flip effect
- ✅ **RTL navigation**
  - Click **LEFT** = forward
  - Click **RIGHT** = back
  - Keyboard: **←** forward, **→** back

## Run on Ubuntu
```bash
cd quran-reader-test
python3 -m http.server 8091
```

Open:
- On same machine: `http://localhost:8091`
- From another PC: `http://<SERVER_IP>:8091`

## Files
- `index.html`
- `css/styles.css`
- `js/app.js`
- `assets/pages/page001.webp ... page074.webp`
- `assets/book.pdf` (reference copy)

## Replace your existing repo with this project
Copy these folders/files into your repo root and commit/push.

## Change the book
If you generate new page images, keep the naming:
`assets/pages/page001.webp` ... and update `TOTAL_PAGES` inside `js/app.js`.
