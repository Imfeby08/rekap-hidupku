/* inti.js — mesin data di perangkat.
   Semua data ada di memori (Cermin), jadi pindah menu dan menyimpan tidak menunggu jaringan.
   Setiap perubahan dijalankan di layar dulu dengan Logika.gs yang sama, lalu dikirim ke server di latar (Antre). */
var KONFIG = window.KONFIG || {};
var DEMO = /[?&]demo\b/.test(location.search) || KONFIG.DEMO === true;
var ADA_SERVER = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(KONFIG.GAS_URL || '') || KONFIG.UJI === true;

function duaDigit(n) { return (n < 10 ? '0' : '') + n; }
function kini() { var d = window.__JAM ? new Date(window.__JAM) : new Date(), h = d.getFullYear() + '-' + duaDigit(d.getMonth() + 1) + '-' + duaDigit(d.getDate()); return { hari: h, bulan: h.slice(0, 7), menit: d.getHours() * 60 + d.getMinutes(), iso: h + 'T' + duaDigit(d.getHours()) + ':' + duaDigit(d.getMinutes()) + ':' + duaDigit(d.getSeconds()) }; }
function idBaru(awal) { var a = new Uint8Array(9); crypto.getRandomValues(a); return awal + '-' + Date.now().toString(36) + Array.prototype.map.call(a, function (x) { return (x % 36).toString(36); }).join(''); }
function jeda(fn, ms) { var t; return function () { clearTimeout(t); t = setTimeout(fn, ms); }; }

/* Tempat simpan. "Ingat perangkat ini" → localStorage (terbuka seketika). Tanpa itu → sessionStorage, hilang saat tab ditutup. */
var Gudang = {
  ingat: false,
  s: function () { return this.ingat ? localStorage : sessionStorage; },
  baca: function (k) { try { return this.s().getItem('rh_' + k); } catch (e) { return null; } },
  tulis: function (k, v) { if (DEMO && k !== 'draf' && k !== 'akun') return true; try { this.s().setItem('rh_' + k, v); return true; } catch (e) { return false; } },
  hapus: function (k) { try { this.s().removeItem('rh_' + k); } catch (e) { } },
  kosongkan: function () { [localStorage, sessionStorage].forEach(function (s) { try { Object.keys(s).forEach(function (k) { if (k.indexOf('rh_') === 0) s.removeItem(k); }); } catch (e) { } }); }
};

/* ---------- API: satu pintu ke Apps Script. text/plain supaya tanpa preflight CORS ---------- */
function GalatApi(code, message, kolom) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.kolom = kolom || ''; }
GalatApi.prototype = Object.create(Error.prototype);
var Api = {
  token: '', ms: 0,
  panggil: function (aksi, payload, o) {
    o = o || {}; var self = this, c = new AbortController(), b = setTimeout(function () { c.abort(); }, o.batas || 45000), isi = payload || {}; if (o.sesudah) isi = Object.assign({}, isi, { _sesudah: o.sesudah });
    if (DEMO) { clearTimeout(b); return Promise.reject(new GalatApi('DEMO', 'Fitur ini butuh server. Di mode contoh belum bisa dipakai.')); }
    return fetch(KONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ action: aksi, token: this.token, payload: isi }), redirect: 'follow', signal: c.signal, keepalive: !!o.pamit })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('bukan JSON'); } })
      .then(function (r) { clearTimeout(b); return r; }, function () { clearTimeout(b); throw new GalatApi('JARINGAN', navigator.onLine === false ? 'Tidak ada koneksi internet.' : 'Server belum bisa dihubungi. Coba lagi.'); })
      .then(function (r) {
        self.ms = r.ms || 0; if (r.tokenBaru) Sesi.pasang(r.tokenBaru);
        if (!r.ok) { var e = r.error || {}; if (e.code === 'AUTH_REQUIRED') Sesi.habis(); throw new GalatApi(e.code, e.message, e.kolom); }
        return o.lengkap ? r : r.data;
      });
  },
  hangatkan: function () { if (!DEMO && ADA_SERVER) try { fetch(KONFIG.GAS_URL + '?w=1', { mode: 'no-cors' }).catch(function () { }); } catch (e) { } }
};

/* ---------- Cermin: salinan tabel di memori ---------- */
var Cermin = {
  tab: {}, vers: {}, rev: 0, siap: false, kotor: {},
  kosong: function () { var t = {}; Object.keys(RH.SKEMA).forEach(function (k) { t[k] = { r: [], i: Object.create(null), h: 0 }; }); this.tab = t; this.vers = {}; this.siap = false; this.rev++; },
  pasang: function (t, baris) { var x = { r: baris, i: Object.create(null), h: 0 }; baris.forEach(function (b, n) { x.i[b.id] = n; }); this.tab[t] = x; this.kotor[t] = 1; this.rev++; },
  terima: function (tabs) { var self = this; Object.keys(tabs).forEach(function (t) { if (!RH.SKEMA[t]) return; var h = tabs[t].h; self.pasang(t, tabs[t].r.map(function (a) { var o = {}; h.forEach(function (k, j) { if (k) o[k] = a[j]; }); return o; })); }); },
  db: {
    all: function (t) { var x = Cermin.tab[t]; if (x.h) Cermin.rapatkan(t); return x.r.slice(); },
    get: function (t, id) { var x = Cermin.tab[t], n = x.i[id]; return n === undefined ? null : x.r[n]; },
    simpan: function (t, b) { var x = Cermin.tab[t], o = {}, n = x.i[b.id]; RH.SKEMA[t].forEach(function (k) { o[k] = b[k] === undefined ? '' : b[k]; }); if (n === undefined) { x.i[b.id] = x.r.length; x.r.push(o); } else x.r[n] = o; Cermin.kotor[t] = 1; Cermin.rev++; },
    hapus: function (t, id) { var x = Cermin.tab[t], n = x.i[id]; if (n === undefined) return; x.r[n] = null; delete x.i[id]; x.h++; Cermin.kotor[t] = 1; Cermin.rev++; }
  },
  rapatkan: function (t) { var x = this.tab[t]; x.r = x.r.filter(Boolean); x.i = Object.create(null); x.r.forEach(function (b, n) { x.i[b.id] = n; }); x.h = 0; },
  simpanNanti: jeda(function () { Cermin.simpan(); }, 700),
  simpan: function () {                                                                          // hanya tabel yang berubah
    var self = this; if (DEMO) return;
    Object.keys(this.kotor).forEach(function (t) { var k = RH.SKEMA[t]; if (!Gudang.tulis('t_' + t, JSON.stringify(self.db.all(t).map(function (b) { return k.map(function (c) { return b[c]; }); })))) self.vers[t] = '?'; });
    this.kotor = {}; Gudang.tulis('vers', JSON.stringify(this.vers));
  },
  pulihkan: function () {
    try {
      var v = JSON.parse(Gudang.baca('vers') || 'null'), self = this; if (!v) return false; this.kosong();
      Object.keys(RH.SKEMA).forEach(function (t) { var s = Gudang.baca('t_' + t), k = RH.SKEMA[t]; if (!s) { v[t] = '?'; return; } self.pasang(t, JSON.parse(s).map(function (a) { var o = {}; k.forEach(function (c, j) { o[c] = a[j]; }); return o; })); });
      this.vers = v; this.kotor = {}; this.siap = true; return true;
    } catch (e) { this.kosong(); return false; }
  }
};
/* Hitungan disimpan selama data belum berubah */
var _memo = {}, _memoRev = -1;
function hitung(kunci, fn) { if (_memoRev !== Cermin.rev) { _memo = {}; _memoRev = Cermin.rev; } return kunci in _memo ? _memo[kunci] : (_memo[kunci] = fn(Cermin.db)); }

/* ---------- Tulis: tampil dulu, kirim di latar ---------- */
function T(aksi, p) {
  RH.jalankan({ db: Cermin.db, now: kini().iso, hari: kini().hari }, aksi, p);                    // galat validasi dilempar ke formulir, tanpa ke server
  Antre.tambah(aksi, JSON.parse(JSON.stringify(p))); Cermin.simpanNanti(); App.gambar();
}
var Antre = {
  d: [], jalan: false, gagal: 0, epoch: 0, salah: '',
  GABUNG: { 'stok.atur': 1, 'minum.atur': 1, 'jurnal.simpan': 1, 'target.capai': 1, 'keg.centang': 1, 'belanja.centang': 1, 'budget.simpan': 1, 'setelan.simpan': 1, 'belanja.budget': 1 },
  tambah: function (a, p) {
    if (DEMO) return; var akhir = this.d[this.d.length - 1];
    if (akhir && !akhir.k && this.GABUNG[a] && akhir.a === a && JSON.stringify([akhir.p.id, akhir.p.kunci, akhir.p.tanggal, akhir.p.bulan, akhir.p.daftar, akhir.p.periode]) === JSON.stringify([p.id, p.kunci, p.tanggal, p.bulan, p.daftar, p.periode]) && a !== 'setelan.simpan') akhir.p = p;
    else this.d.push({ a: a, p: p });
    this.catat(); this.status(); this.nanti();
  },
  catat: function () { Gudang.tulis('antre', JSON.stringify(this.d.map(function (x) { return { a: x.a, p: x.p }; }))); },
  nanti: jeda(function () { Antre.kirim(); }, 250),
  kirim: function (pamit) {
    var self = this; if (this.jalan || !this.d.length || !Api.token) return Promise.resolve(); clearTimeout(this.ulang); this.jalan = true; this.status();
    var ops = this.d.slice(0, 25); ops.forEach(function (x) { x.k = 1; });                        // k = sedang dikirim, jangan digabung lagi
    return Api.panggil('tulis', { ops: ops.map(function (x) { return { a: x.a, p: x.p }; }) }, { pamit: pamit }).then(function (r) {
      self.jalan = false; self.gagal = 0; self.epoch++; self.d.splice(0, ops.length); self.catat();
      var beda = false; Object.keys(r.vers || {}).forEach(function (t) { var v = r.vers[t]; if (Cermin.vers[t] === v[0]) Cermin.vers[t] = v[1]; else if (RH.SKEMA[t]) { Cermin.vers[t] = '?'; beda = true; } }); Cermin.simpanNanti();
      var tolak = (r.hasil || []).filter(function (h) { return !h.ok; })[0]; if (tolak) { Pesan('Satu perubahan ditolak server: ' + tolak.error.message, 'galat'); Cermin.vers = {}; beda = true; }
      if (r.nq) Api.panggil('notif.kuras', {}).catch(function () { });
      self.status(); if (self.d.length) self.kirim(); else if (beda) Sinkron.jalan(true);
    }, function (e) {
      self.jalan = false; ops.forEach(function (x) { delete x.k; }); self.gagal++; self.salah = e.message; self.status();
      if (e.code !== 'AUTH_REQUIRED') self.ulang = setTimeout(function () { self.kirim(); }, Math.min(60000, 2000 * Math.pow(2, self.gagal)));   // aman diulang: setiap perubahan membawa ID sendiri
    });
  },
  status: function () { var el = document.getElementById('status'); if (el) el.innerHTML = Bagian.status(); }
};
/* ---------- Sinkron: ambil hanya tabel yang berubah di server ---------- */
var Sinkron = {
  jalanKini: false, terakhir: 0,
  jalan: function (paksa) {
    var self = this; if (DEMO || !Api.token || this.jalanKini || Antre.jalan || (Antre.d.length && !paksa)) return Promise.resolve(false);
    this.jalanKini = true; var ep = Antre.epoch;
    return Api.panggil('data.sinkron', { vers: Cermin.vers }).then(function (r) { self.jalanKini = false; if (ep !== Antre.epoch || Antre.jalan) { setTimeout(function () { self.jalan(); }, 300); return false; } self.pasang(r); return true; }, function (e) { self.jalanKini = false; throw e; });
  },
  pasang: function (r) {
    var ada = Object.keys(r.tabs || {}).length > 0; Cermin.terima(r.tabs || {}); Object.assign(Cermin.vers, r.vers); Cermin.siap = true; this.terakhir = Date.now();
    if (ada) Antre.d.forEach(function (x) { try { RH.jalankan({ db: Cermin.db, now: kini().iso, hari: kini().hari }, x.a, x.p); } catch (e) { } });   // perubahan yang belum terkirim dipasang lagi di atas data server
    if (ada) { Cermin.simpanNanti(); App.gambar(); }
    if (RH.perluTerbit(Cermin.db, kini().bulan)) T('bill.terbit', { bulan: kini().bulan });
  }
};
/* ---------- Sesi ---------- */
var Sesi = {
  pasang: function (t) { Api.token = t; Gudang.tulis('token', t); },
  pulihkan: function () { try { Gudang.ingat = localStorage.getItem('rh_ingat') === '1'; } catch (e) { } Api.token = Gudang.baca('token') || ''; try { Antre.d = JSON.parse(Gudang.baca('antre') || '[]'); } catch (e) { } return !!Api.token; },
  masuk: function (sandi, ingat) {
    return Api.panggil('auth.login', { sandi: sandi, ingat: ingat }, { lengkap: true, sesudah: [['data.sinkron', {}]] }).then(function (r) {   // masuk + seluruh data dalam satu panggilan
      var antre = Antre.d; if (Gudang.ingat !== ingat) Gudang.kosongkan(); Gudang.ingat = ingat; if (ingat) localStorage.setItem('rh_ingat', '1');
      Antre.d = antre; Antre.catat(); Sesi.pasang(r.data.token); Cermin.kosong(); var s = r.sesudah && r.sesudah[0]; if (s && s.ok) { Sinkron.pasang(s.data); return true; } return Sinkron.jalan(true);
    }).then(function () { if (Antre.d.length) Antre.kirim(); });
  },
  habis: function () { Api.token = ''; Gudang.hapus('token'); App.layar('masuk'); },
  keluar: function () { Api.token = ''; Antre.d = []; Gudang.kosongkan(); Gudang.ingat = false; Cermin.kosong(); location.hash = ''; App.layar('masuk'); }
};
