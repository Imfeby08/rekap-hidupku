/* sw.js — menyimpan berkas tampilan agar aplikasi terbuka seketika, juga tanpa internet.
   Data dari Apps Script TIDAK pernah disimpan di sini. Naikkan VERSI setiap kali berkas tampilan berubah. */
const VERSI = 'rekap-1.1.0';
const ASET = ['./', './index.html', './css/sidebar.css?v=1.1.0', './css/style.css?v=1.1.0', './css/rubik.woff2', './js/config.js?v=1.0.0', './js/ikon.js?v=1.1.0', './js/logika.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/ui.js?v=1.0.0', './js/ekspor.js?v=1.0.0', './js/halaman.js?v=1.1.0', './js/sidebar.js?v=1.1.0', './js/app.js?v=1.1.0', './manifest.json', './gambar/latar.jpg', './gambar/dompet.svg', './gambar/celengan.svg', './gambar/kalender.svg', './gambar/keranjang.svg', './gambar/tagihan.svg', './gambar/makan.svg', './ikon/ikon-192.png', './ikon/ikon-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(VERSI).then((c) => c.addAll(ASET.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((x) => x.startsWith('rekap-') && x !== VERSI).map((x) => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const kunci = e.request.mode === 'navigate' ? './index.html' : e.request;
  e.respondWith(caches.open(VERSI).then(async (c) => {                                         // tampil dari simpanan, lalu perbarui di latar untuk pembukaan berikutnya
    const ada = await c.match(kunci), baru = fetch(e.request).then((r) => { if (r.ok && r.type === 'basic') c.put(kunci, r.clone()); return r; });
    if (ada) { e.waitUntil(baru.catch(() => { })); return ada; } return baru;
  }));
});
