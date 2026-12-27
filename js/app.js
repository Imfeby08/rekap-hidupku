/* app.js — perpindahan halaman, tombol, dan formulir */
var UANG = ['transaksi', 'simulasi', 'saving'], Navigasi = null;           // Navigasi = sidebar.js, digambar sekali lalu hanya ditandai
var App = {
  kini: '', pasang: null, _antre: 0,
  layar: function (n) { document.body.dataset.layar = n; if (n === 'masuk') { el('#masuk').hidden = false; el('#app').hidden = true; layarMasuk(); } else { el('#masuk').hidden = true; el('#app').hidden = false; } },
  rute: function () { var r = location.hash.replace(/^#\/?/, '').split('?')[0]; return Halaman[r] ? r : 'dashboard'; },
  buka: function () { if (this.rute() === 'pengaturan' && !S.rahasia && !DEMO && Api.token) Api.panggil('rahasia.lihat').then(function (r) { S.rahasia = r; App.gambar(); }, function () { }); var r = this.rute(), pindah = r !== this.kini; this.kini = r; this.menu(); this.isi(); if (pindah) { window.scrollTo(0, 0); el('#isi').scrollTop = 0; el('#isi').focus({ preventScroll: true }); } document.title = { dashboard: 'Rekap Hidupku', transaksi: 'Transaksi', simulasi: 'Budget', saving: 'Saving & tagihan', kegiatan: 'Kegiatan', belanja: 'Belanja', pengaturan: 'Pengaturan' }[r] + (r === 'dashboard' ? '' : ' · Rekap Hidupku'); },
  isi: function () {
    var a = el('#isi'); if (!Cermin.siap) { a.innerHTML = '<div class="kerangka" aria-label="Memuat data"><i></i><i></i><i></i><i></i><i></i><i></i></div>'; return; }
    if (a.dataset.rute !== this.kini) { a.innerHTML = ''; a.dataset.rute = this.kini; } gambarKe(a, Halaman[this.kini]());
  },
  gambar: function () { var s = this; if (this._antre) return; this._antre = requestAnimationFrame(function () { s._antre = 0; if (Cermin.siap && document.body.dataset.layar === 'app') s.isi(); }); },
  menu: function () {
    if (!Navigasi) Navigasi = Sidebar.pasang({
      kunci: 'rekap', nama: 'Rekap Hidupku', logo: '<img src="./ikon/ikon-192.png" alt="" width="40" height="40">', ke: function (h) { location.hash = h; }, utamaHp: ['dashboard', 'keuangan', 'kegiatan', 'belanja'],
      sisip: '<div class="jr"><b>Isi jurnal malam ini</b><small>Dua menit saja sebelum tidur.</small><a class="tb" href="#/kegiatan">Tulis sekarang</a></div>',
      menu: [
        { id: 'dashboard', label: 'Dashboard', labelHp: 'Beranda', ikon: ik('dashboard'), href: '#/dashboard' },
        { id: 'keuangan', label: 'Keuangan', ikon: ik('dompet'), sub: [{ id: 'transaksi', label: 'Transaksi & rekap', ikon: ik('pindah'), href: '#/transaksi' }, { id: 'simulasi', label: 'Simulasi budget', ikon: ik('porsi'), href: '#/simulasi' }, { id: 'saving', label: 'Saving & tagihan', ikon: ik('tabungan'), href: '#/saving' }] },
        { id: 'kegiatan', label: 'Kegiatan', ikon: ik('kalender'), href: '#/kegiatan' },
        { id: 'belanja', label: 'Belanja', ikon: ik('keranjang'), href: '#/belanja' },
        { id: 'pengaturan', label: 'Pengaturan', ikon: ik('atur'), href: '#/pengaturan', bawah: true },
        { id: 'keluar', label: 'Keluar', ikon: ik('keluar'), bawah: true, aksi: function () { jaga(Aksi['app.keluar']); } }
      ]
    });
    var uang = UANG.indexOf(this.kini) >= 0; Navigasi.tandai(uang ? 'keuangan' : this.kini, uang ? this.kini : '');
  }
};

/* ---------- Layar masuk ---------- */
function layarMasuk() {
  var ada = ADA_SERVER, w = el('#masuk'); if (w.dataset.isi === String(ada) && w.innerHTML) return; w.dataset.isi = String(ada);
  w.innerHTML = '<form class="kotak-masuk" novalidate><img src="ikon/ikon-192.png" alt="" width="72" height="72"><h1>Rekap Hidupku</h1>' + (ada ? '<p>Masukkan sandi untuk membuka catatanmu.</p>' + '<input class="sr" type="text" name="username" value="pemilik" autocomplete="username" tabindex="-1" aria-hidden="true" readonly>' + F.isi('sandi', 'Sandi', '', { type: 'password', ac: 'current-password', auto: 1 }) + F.centang('ingat', 'Ingat perangkat ini', false, 'Aplikasi langsung terbuka tanpa menunggu karena data disalin ke perangkat ini. Jangan aktifkan di perangkat bersama.') + '<em class="salah" data-salah="" role="alert"></em><button class="tb utama penuh">Masuk</button>' : '<p>Alamat server belum diisi di <code>js/config.js</code>. Ikuti panduan pemasangan, atau lihat dulu dengan data contoh.</p>') + '<a class="tb penuh" href="?demo">Lihat mode contoh</a></form>';
  var f = el('form', w); Api.hangatkan();
  f.onsubmit = function (e) {
    e.preventDefault(); if (!ada) return; var d = F.ambil(f), b = el('button.utama', f); F.salah(f); if (!d.sandi) { F.salah(f, { kolom: 'sandi', message: 'Sandi wajib diisi.' }); return; }
    b.disabled = true; b.classList.add('muter'); b.innerHTML = ik('putar') + ' Membuka catatanmu…';
    Sesi.masuk(d.sandi, d.ingat === 'YA').then(function () { App.layar('app'); App.buka(); Antre.status(); }, function (x) { F.salah(f, x); }).then(function () { b.disabled = false; b.classList.remove('muter'); b.textContent = 'Masuk'; el('[name=sandi]', f).value = ''; });
  };
}

/* ---------- Formulir ---------- */
function formTx(t, tipe) {
  var a = akunOpsi(); if (!a.length) { Pesan('Tambah bank atau e-wallet dulu.'); formAkun(); return; }
  var baru = !t, sav = t && t.kelompok === 'Saving'; t = t || { tipe: tipe || 'Keluar', tanggal: kini().hari, akunAsal: Gudang.baca('akun') || a[0][0], akunTujuan: '', kategori: '', nominal: 0, catatan: '' };
  function badan(v) {
    var o = '', k = v.kategori, d = katOpsi(v.tipe); if (k && v.tipe !== 'Pindah' && d.indexOf(k) < 0) d.push(k);
    if (v.tipe !== 'Pindah') o += F.cip('kategori', 'Kategori', k, d, 'pink');
    o += '<div class="berdua">' + (v.tipe !== 'Masuk' ? F.pilih('akunAsal', v.tipe === 'Pindah' ? 'Dari' : 'Akun', v.akunAsal, a, sav ? { kosong: 'Di luar catatan' } : {}) : '') + (v.tipe !== 'Keluar' ? F.pilih('akunTujuan', v.tipe === 'Pindah' ? 'Ke' : 'Masuk ke', v.akunTujuan || (v.tipe === 'Masuk' ? v.akunAsal : (a.filter(function (x) { return x[0] !== v.akunAsal; })[0] || [''])[0]), a, sav ? { kosong: 'Di luar catatan' } : {}) : '') + F.tgl('tanggal', 'Tanggal', v.tanggal) + '</div>';
    return o + F.isi('catatan', 'Catatan', v.catatan, { ph: 'Contoh: makan siang nasi padang', maks: 200 });
  }
  var id = baru ? idBaru('TRX') : t.id, foto = null;
  Lembar.buka({
    judul: baru ? 'Catat transaksi' : 'Ubah transaksi', tombol: baru ? 'Simpan transaksi' : 'Simpan', hapus: baru ? null : function () { Lembar.yakin('Hapus transaksi?', (t.catatan || t.kategori) + ' ' + rp(t.nominal) + ' akan dihapus dan saldo dihitung ulang.', 'Hapus transaksi', function () { T('tx.hapus', { id: t.id }); Pesan('Transaksi dihapus'); }); },
    isi: (t.rujukan ? '<input type="hidden" name="tipe" value="' + t.tipe + '"><p class="redup">Terhubung ke ' + (sav ? 'saving' : 'tagihan') + '.</p>' : F.cip('tipe', 'Jenis', t.tipe, ['Keluar', 'Masuk', 'Pindah'], 'ruas3')) + F.uang('nominal', 'Nominal', t.nominal, { kelas: 'besar', auto: 1 }) + '<div id="badan-tx">' + badan(t) + '</div><label class="tb penuh foto">' + ik('kamera') + '<span>' + (t.struk ? 'Ganti foto struk' : 'Lampirkan foto struk') + '</span><input type="file" accept="image/*" class="sr"></label>',
    siap: function (f) {
      f.addEventListener('change', function (e) { if (e.target.name === 'tipe') { var v = F.ambil(f); v.kategori = ''; v.akunAsal = v.akunAsal || v.akunTujuan; el('#badan-tx', f).innerHTML = badan(v); } if (e.target.type === 'file' && e.target.files[0]) { el('.foto span', f).textContent = 'Menyiapkan foto…'; kecilkan(e.target.files[0]).then(function (d) { foto = d; el('.foto span', f).textContent = 'Foto siap, disimpan bersama transaksi'; }, function () { el('.foto span', f).textContent = 'Foto tidak bisa dibaca. Pilih yang lain'; }); } });
    },
    simpan: function (d) { d.id = id; T('tx.simpan', d); Gudang.tulis('akun', d.akunAsal || d.akunTujuan); if (foto) kirimStruk(id, foto); Pesan(baru ? 'Tercatat ' + d.nominal : 'Perubahan disimpan'); }
  });
}
function kecilkan(file) {                                                                        // sisi terpanjang 1.600 px, JPG
  return new Promise(function (ok, gagal) { var u = URL.createObjectURL(file), g = new Image(); g.onload = function () { var s = Math.min(1, 1600 / Math.max(g.width, g.height)), c = document.createElement('canvas'); c.width = Math.round(g.width * s); c.height = Math.round(g.height * s); c.getContext('2d').drawImage(g, 0, 0, c.width, c.height); URL.revokeObjectURL(u); ok(c.toDataURL('image/jpeg', .8)); }; g.onerror = gagal; g.src = u; });
}
function kirimStruk(id, data) {
  if (DEMO) { Pesan('Di mode contoh, foto tidak disimpan'); return; }
  (function coba(n) { if (Antre.d.length) { if (n > 40) { Pesan('Foto belum terkirim. Buka transaksinya dan lampirkan lagi.', 'galat'); return; } setTimeout(function () { coba(n + 1); }, 500); return; } Api.panggil('struk.unggah', { id: id, data: data }).then(function (r) { var t = Cermin.db.get('Transaksi', id); if (t) { t.struk = r.struk; Cermin.db.simpan('Transaksi', t); } var v = r.vers && r.vers.Transaksi; if (v && Cermin.vers.Transaksi === v[0]) Cermin.vers.Transaksi = v[1]; Cermin.simpanNanti(); App.gambar(); Pesan('Foto struk tersimpan'); }, function (e) { Pesan('Foto struk gagal: ' + e.message, 'galat'); }); })(0);
}
function formAkun(a) {
  var baru = !a; a = a || { nama: '', jenis: 'Bank', saldoAwal: 0 };
  Lembar.buka({ judul: baru ? 'Tambah akun' : 'Ubah akun', isi: F.isi('nama', 'Nama', a.nama, { ph: 'Contoh: Bank BCA atau GoPay', auto: 1, maks: 40 }) + F.cip('jenis', 'Jenis', a.jenis, ['Bank', 'E-wallet', 'Tunai']) + F.uang('saldoAwal', 'Saldo awal', a.saldoAwal, { bantu: 'Uang yang ada sebelum transaksi pertama dicatat di aplikasi ini.' }),
    hapus: baru ? null : function () { Lembar.yakin('Hapus ' + a.nama + '?', 'Riwayat transaksinya tetap tersimpan.', 'Hapus akun', function () { T('akun.hapus', { id: a.id }); }); },
    simpan: function (d) { d.id = baru ? idBaru('AKN') : a.id; T('akun.simpan', d); Pesan('Akun disimpan'); } });
}
function formSaving(s, jenis) {
  var baru = !s; s = s || { jenis: jenis || 'Sinking Fund', nama: '', target: 0, saldoAwal: 0, tanggalTarget: '', setoran: 0, akun: '' };
  Lembar.buka({ judul: baru ? 'Tambah tujuan' : 'Ubah tujuan', isi: F.cip('jenis', 'Jenis', s.jenis, [['Sinking Fund', 'Sinking Fund'], ['Financial Goals', 'Financial Goals'], ['Invest', 'Invest / Savings']]) + F.isi('nama', 'Nama', s.nama, { ph: 'Contoh: Mudik, Haji, Dana darurat', maks: 60 }) + '<div class="berdua">' + F.uang('target', 'Target', s.target, { bantu: 'Boleh kosong untuk Invest / Savings' }) + F.uang('saldoAwal', 'Sudah terkumpul', s.saldoAwal) + F.tgl('tanggalTarget', 'Tercapai pada', s.tanggalTarget) + F.pilih('akun', 'Disimpan di', s.akun, akunOpsi(), { kosong: 'Di luar akun yang dicatat' }) + '</div>',
    hapus: baru ? null : function () { Lembar.yakin('Hapus ' + s.nama + '?', 'Riwayat setorannya tetap ada di daftar transaksi.', 'Hapus tujuan', function () { T('saving.hapus', { id: s.id }); }); },
    simpan: function (d) { d.id = baru ? idBaru('SAV') : s.id; T('saving.simpan', d); Pesan('Tujuan disimpan'); } });
}
function formGerak(id, jenis) {
  var d = RH.saving(Cermin.db, kini().bulan, kini().hari).semua.filter(function (s) { return !jenis || s.jenis === jenis; }), a = akunOpsi(), s = d.filter(function (x) { return x.id === id; })[0] || d[0]; if (!s) return; if (!a.length) { formAkun(); return; }
  Lembar.buka({ judul: 'Setor atau ambil', tombol: 'Simpan', teksHapus: 'Ubah tujuan', hapus: function () { var i = el('#lembar [name=idSaving]').value; formSaving(Cermin.db.get('Saving', i)); },
    isi: F.cip('arah', 'Gerakan', 'Setor', ['Setor', 'Ambil'], 'ruas3') + F.pilih('idSaving', 'Tujuan', s.id, d.map(function (x) { return [x.id, x.nama + ' (' + rp(x.terkumpul) + ')']; })) + F.uang('nominal', 'Nominal', s.saran || s.setoran || 0, { kelas: 'besar', auto: 1, bantu: s.saran ? 'Saran ' + rp(s.saran) + ' per bulan agar tercapai tepat waktu' : '' }) + '<div class="berdua">' + F.pilih('akun', 'Akun', Gudang.baca('akun') || a[0][0], a, { bantu: 'Setor diambil dari akun ini. Ambil masuk ke akun ini.' }) + F.tgl('tanggal', 'Tanggal', kini().hari) + '</div>',
    simpan: function (x) { x.id = idBaru('TRX'); T('saving.gerak', x); Pesan(x.arah === 'Setor' ? 'Setoran dicatat' : 'Pengambilan dicatat'); } });
}
function formBill(b) {
  var baru = !b, bl = S.sav.bulan, m; b = b || { nama: '', nominal: 0, jatuhTempo: bl === kini().bulan ? kini().hari : bl + '-01', akun: (akunOpsi()[0] || [''])[0] }; m = b.idMaster && Cermin.db.get('Bills_Master', b.idMaster); var ulang = baru || (m && m.aktif !== 'TIDAK');
  if (!baru && b.status === 'Lunas') { Pesan('Batalkan lunas dulu sebelum mengubah tagihan ini.'); return; }
  Lembar.buka({ judul: baru ? 'Tambah tagihan' : 'Ubah tagihan', isi: F.isi('nama', 'Nama tagihan', b.nama, { ph: 'Contoh: Kos, SPP, Canva', auto: baru, maks: 60 }) + F.uang('nominal', 'Nominal', b.nominal) + '<div class="berdua">' + F.tgl('jatuhTempo', 'Jatuh tempo', b.jatuhTempo) + F.pilih('akun', 'Bayar dari', b.akun, akunOpsi(), { kosong: 'Pilih nanti' }) + '</div>' + F.centang('berulang', 'Berulang setiap bulan', ulang, 'Tagihan bulan berikutnya dibuat otomatis.') + (m && !baru ? F.centang('semuaBulan', 'Pakai nominal dan tanggal ini untuk bulan berikutnya', false) : ''),
    hapus: baru ? null : function () { Lembar.buka({ judul: 'Hapus ' + b.nama + '?', lebar: 'kecil', isi: m ? F.centang('semuaBulan', 'Hentikan juga untuk bulan berikutnya', false) : '<p>Tagihan ini akan dihapus.</p>', tombol: 'Hapus tagihan', simpan: function (d) { T('bill.hapus', { id: b.id, semuaBulan: d.semuaBulan }); Pesan('Tagihan dihapus'); } }); },
    simpan: function (d) { d.id = baru ? idBaru('BIL') : b.id; d.bulan = baru ? bl : b.bulan; T('bill.simpan', d); Pesan('Tagihan disimpan'); } });
}
function formKegiatan(k) {
  var baru = !k; k = k || { nama: '', jenis: S.keg.jenis, golongan: 'Pribadi', tanggalMulai: S.keg.jenis === 'Harian' ? S.keg.t : kini().hari, jam: '', pengulangan: 'Sekali', hari: '', tanggalSelesai: '' };
  Lembar.buka({ judul: baru ? 'Tambah kegiatan' : 'Ubah kegiatan', isi: F.isi('nama', 'Kegiatan', k.nama, { ph: 'Contoh: Rapat tim', auto: baru, maks: 120 }) + F.cip('golongan', 'Golongan', k.golongan, ['Pekerjaan', 'Pribadi', 'Belajar']) + '<div class="berdua">' + F.tgl('tanggalMulai', 'Tanggal', k.tanggalMulai) + F.isi('jam', 'Jam', (k.jam || '').replace('.', ':'), { type: 'time', bantu: 'Isi agar mendapat pengingat' }) + F.pilih('pengulangan', 'Berulang', k.pengulangan, [['Sekali', 'Tidak berulang'], ['Harian', 'Setiap hari'], ['Mingguan', 'Setiap minggu'], ['Bulanan', 'Setiap bulan'], ['Tahunan', 'Setiap tahun']]) + F.pilih('jenis', 'Tampil di jadwal', k.jenis, [['Harian', 'Harian saja'], ['Mingguan', 'Harian dan mingguan'], ['Bulanan', 'Sampai bulanan'], ['Tahunan', 'Sampai tahunan']]) + '</div><div id="hr"' + (k.pengulangan === 'Mingguan' ? '' : ' hidden') + '>' + F.hari(k.hari) + '</div><div id="sl"' + (k.pengulangan === 'Sekali' ? ' hidden' : '') + '>' + F.tgl('tanggalSelesai', 'Berhenti pada (boleh kosong)', k.tanggalSelesai) + '</div>',
    siap: function (f) { f.addEventListener('change', function (e) { if (e.target.name === 'pengulangan') { el('#hr', f).hidden = e.target.value !== 'Mingguan'; el('#sl', f).hidden = e.target.value === 'Sekali'; } }); },
    hapus: baru ? null : function () { Lembar.yakin('Hapus kegiatan?', k.nama + (k.pengulangan === 'Sekali' ? '' : ' beserta semua pengulangannya') + ' akan dihapus.', 'Hapus kegiatan', function () { T('keg.hapus', { id: k.id }); }); },
    simpan: function (d) { d.id = baru ? idBaru('KEG') : k.id; if (d.pengulangan === 'Sekali') d.tanggalSelesai = ''; T('keg.simpan', d); Pesan('Kegiatan disimpan'); } });
}
function formTarget(t) {
  var baru = !t, kn = RH.kunciPeriode(S.keg.jenis, S.keg.t); t = t || { nama: '', periode: S.keg.jenis, target: '', satuan: '', berulang: 'YA' };
  Lembar.buka({ judul: baru ? 'Tambah target' : 'Ubah target', isi: F.isi('nama', 'Target', t.nama, { ph: 'Contoh: Baca buku', auto: baru, maks: 80 }) + '<div class="berdua">' + F.isi('target', 'Angka', t.target === '' ? '' : RH.desimal(t.target), { angka: 1, ph: '20' }) + F.isi('satuan', 'Satuan', t.satuan, { ph: 'halaman', maks: 20 }) + '</div>' + F.centang('berulang', 'Mulai lagi dari nol setiap ' + { Harian: 'hari', Mingguan: 'minggu', Bulanan: 'bulan', Tahunan: 'tahun' }[t.periode], t.berulang === 'YA'),
    hapus: baru ? null : function () { Lembar.yakin('Hapus target?', t.nama + ' akan dihapus.', 'Hapus target', function () { T('target.hapus', { id: t.id }); }); },
    simpan: function (d) { d.id = baru ? idBaru('TGT') : t.id; d.periode = t.periode; d.kunci = kn; T('target.simpan', d); } });
}
function formMakan(m) {
  var baru = !m; m = m || { jam: '', jenis: '', menu: '', hari: '' };
  Lembar.buka({ judul: baru ? 'Tambah jadwal makan atau minum' : 'Ubah jadwal', isi: '<div class="berdua">' + F.isi('jam', 'Jam', m.jam.replace('.', ':'), { type: 'time' }) + F.isi('jenis', 'Jenis', m.jenis, { ph: 'Sarapan, camilan, minum', maks: 30 }) + '</div>' + F.isi('menu', 'Menu', m.menu, { ph: 'Contoh: nasi, ayam, sayur bening', maks: 120 }) + F.hari(m.hari) + '<p class="redup">Kosongkan hari agar berlaku setiap hari.</p>',
    hapus: baru ? null : function () { T('makan.hapus', { id: m.id }); Lembar.tutup(); }, simpan: function (d) { d.id = baru ? idBaru('MKN') : m.id; T('makan.simpan', d); } });
}
function formBarang(d, r) {
  var baru = !r, st = r && Cermin.db.get('Stok', RH.idStok(r.daftar, r.nama)); d = r ? r.daftar : d; r = r || { nama: '', harga: 0 }; st = st || { sisa: 0, penuh: '', satuan: '' };
  Lembar.buka({ judul: baru ? 'Tambah barang ' + d.toLowerCase() : 'Ubah barang', isi: F.isi('nama', 'Nama barang', r.nama, { ph: 'Contoh: Beras 5 kg', auto: baru, maks: 60 }) + F.uang('harga', 'Harga', r.harga) + '<div class="bertiga">' + F.isi('sisa', 'Sisa stok', RH.desimal(st.sisa), { angka: 1 }) + F.isi('penuh', 'Stok penuh', st.penuh === '' ? '' : RH.desimal(st.penuh), { angka: 1, ph: '5' }) + F.isi('satuan', 'Satuan', st.satuan, { ph: 'kg', maks: 12 }) + '</div>',
    hapus: baru ? null : function () { try { T('belanja.hapus', { id: r.id }); Lembar.tutup(); } catch (e) { F.salah(el('#lembar form'), e); } }, simpan: function (x) { x.id = baru ? idBaru('BLJ') : r.id; x.daftar = d; x.periode = baru ? RH.periodeBelanja(d, S.blj[d]) : r.periode; T('belanja.simpan', x); } });
}
function formKategori(k, kel) {
  var baru = !k; k = k || { nama: '', kelompok: kel, batas: 0 };
  Lembar.buka({ judul: baru ? 'Tambah kategori' : 'Ubah kategori', isi: F.isi('nama', 'Nama', k.nama, { auto: 1, maks: 40 }) + (k.kelompok === 'Spending' ? F.uang('batas', 'Batas per bulan (boleh kosong)', k.batas, { bantu: 'Kamu diingatkan saat pengeluaran kategori ini mendekati batas.' }) : ''),
    hapus: baru ? null : function () { Lembar.yakin('Hapus ' + k.nama + '?', 'Transaksi lama tetap memakai nama kategori ini.', 'Hapus kategori', function () { T('kategori.hapus', { id: k.id }); }); }, simpan: function (d) { d.id = baru ? idBaru('KAT') : k.id; d.kelompok = k.kelompok; T('kategori.simpan', d); } });
}

/* ---------- Tombol: data-a="nama" ---------- */
var Aksi = {
  'lembar.tutup': function () { Lembar.tutup(); }, 'lembar.hapus': function () { var f = Lembar.o && Lembar.o.hapus; if (f) f(); },
  'antre.ulang': function () { Antre.gagal = 0; Antre.kirim(); },
  'notif.buka': function () { var n = notif(); Lembar.buka({ judul: 'Notifikasi', lebar: 'kecil', isi: n.length ? '<div class="nts">' + n.map(function (x) { return '<a class="nt ' + x.jenis + '" href="#/' + x.ke + '" data-a="lembar.tutup"><strong>' + h(x.judul) + '</strong><span>' + h(x.isi) + '</span></a>'; }).join('') + '</div>' : '<p>Tidak ada yang perlu diingatkan sekarang.</p>' }); },
  'tx.baru': function () { formTx(); }, 'tx.ubah': function (d) { formTx(Cermin.db.get('Transaksi', d.v)); },
  'tx.mode': function (d) { S.tx.mode = d.v; S.tx.n = 50; App.isi(); }, 'tx.bulan': function (d) { S.tx.bulan = d.v; S.tx.mode = 'bulan'; S.tx.n = 50; App.isi(); },
  'tx.geser': function (d) { S.tx.bulan = geserBulan(S.tx.bulan, d.n * (S.tx.mode === 'tahun' ? 12 : 1)); S.tx.n = 50; App.isi(); }, 'tx.lagi': function () { S.tx.n += 100; App.isi(); },
  'tx.bersih': function () { S.tx.q = S.tx.akun = S.tx.tipe = S.tx.kat = ''; App.isi(); },
  'tx.excel': function () {
    var d = saringTx(), s = S.tx, p = s.mode === 'tahun' ? s.bulan.slice(0, 4) : s.bulan; if (!d.length) { Pesan('Tidak ada transaksi untuk diunduh.'); return; }
    Ekspor.unduh(Ekspor.xlsx([{ nama: 'Transaksi ' + p, kepala: ['Tanggal', 'Jenis', 'Kelompok', 'Kategori', 'Dari akun', 'Ke akun', 'Nominal', 'Catatan'], lebar: [12, 10, 12, 20, 18, 18, 16, 36], baris: d.map(function (t) { return [t.tanggal, t.tipe, t.kelompok, t.kategori, namaAkun(t.akunAsal), namaAkun(t.akunTujuan), Number(t.nominal), t.catatan]; }) }]), 'Transaksi ' + p + '.xlsx'); Pesan(d.length + ' transaksi diunduh');
  },
  'tx.pdf': function () {
    var d = saringTx(), s = S.tx, th = s.mode === 'tahun', p = th ? s.bulan.slice(0, 4) : s.bulan, m = 0, k = 0; if (!d.length) { Pesan('Tidak ada transaksi untuk diunduh.'); return; } d.forEach(function (t) { if (t.tipe === 'Masuk') m += +t.nominal; if (t.tipe === 'Keluar') k += +t.nominal; });
    var sar = [s.akun && namaAkun(s.akun), s.tipe, s.kat, s.q && 'cari "' + s.q + '"'].filter(Boolean).join(', ');
    Ekspor.unduh(Ekspor.pdf({ judul: 'Transaksi ' + (th ? p : RH.namaBulan(p)), sub: 'Rekap Hidupku, dibuat ' + RH.tgl(kini().hari) + (sar ? '. Saringan: ' + sar : ''), ringkas: [['Uang masuk', rp(m)], ['Uang keluar', rp(k)], ['Selisih', rp(m - k)]], kolom: [{ n: 'Tanggal', l: 62 }, { n: 'Catatan', l: 165 }, { n: 'Kategori', l: 104 }, { n: 'Akun', l: 100 }, { n: 'Nominal', l: 84, kanan: 1 }], baris: d.map(function (t) { return [RH.tgl(t.tanggal, 'pendek') + (th ? '' : ''), t.catatan || t.kategori, t.kategori, akunTx(t).replace('→', '>'), (t.tipe === 'Masuk' ? '+' : t.tipe === 'Keluar' ? '-' : '') + rp(t.nominal)]; }) }), 'Transaksi ' + p + '.pdf'); Pesan(d.length + ' transaksi diunduh');
  },
  'laporan.buka': function () {
    var s = S.tx, b = s.bulan; Lembar.buka({ judul: 'Laporan', tombol: 'Buat PDF', isi: '<p>Laporan lengkap dari template Google Docs: ringkasan, kategori, akun, saving, tagihan, dan transaksi. Salinannya tersimpan di Google Drive.</p>' + F.cip('periode', 'Periode', s.mode === 'tahun' ? b.slice(0, 4) : b, [[b, RH.namaBulan(b)], [b.slice(0, 4), 'Tahun ' + b.slice(0, 4)]]) + '<div id="lap" class="redup"></div>',
      siap: function (f) { if (DEMO) return; Api.panggil('laporan.daftar').then(function (r) { var x = el('#lap', f); if (x) x.innerHTML = (r.dokumen.length ? '<h3>Laporan terakhir</h3><ul class="baris">' + r.dokumen.slice(0, 5).map(function (d) { return '<li><span>' + h(d.nomor) + '</span><a href="https://drive.google.com/file/d/' + h(d.fileId) + '/view" target="_blank" rel="noopener">Buka di Drive</a></li>'; }).join('') + '</ul>' : '') + '<h3>Ubah desain laporan</h3><ul class="baris">' + r.template.map(function (t) { return '<li><a href="https://docs.google.com/document/d/' + h(t.fileId) + '/edit" target="_blank" rel="noopener">' + h(t.nama) + '</a><button type="button" class="tb kecil" data-a="laporan.pindai" data-v="' + h(t.id) + '">Periksa</button></li>'; }).join('') + '</ul>'; }, function () { }); },
      simpan: function (d) { var a = Antre.d.length ? Antre.kirim() : Promise.resolve(); return a.then(function () { return Api.panggil('laporan.buat', { periode: d.periode }, { batas: 120000 }); }).then(function (r) { var b = atob(r.pdf), u = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); Ekspor.unduh(new Blob([u], { type: 'application/pdf' }), r.nama); Pesan('Laporan ' + r.nomor + ' selesai'); }); } });
  },
  'laporan.pindai': function (d, b) { b.disabled = true; Api.panggil('laporan.pindai', { id: d.v }).then(function (r) { b.disabled = false; Pesan(r.asing.length ? 'Penanda tidak dikenal: ' + r.asing.join(', ') : 'Template siap, ' + r.bidang.length + ' penanda dikenali', r.asing.length ? 'galat' : ''); }, function (e) { b.disabled = false; Pesan(e.message, 'galat'); }); },
  'bud.geser': function (d) { S.budBulan = geserBulan(S.budBulan, +d.n); S.bud = null; App.isi(); },
  'bud.baris': function (d) { var b = drafBudget(); b[d.v].push({ nama: '', nominal: 0 }); b.ubah = true; App.isi(); var i = document.querySelectorAll('[data-i="bud.' + d.v + '"][name=nama]'); if (i.length) i[i.length - 1].focus(); },
  'bud.buang': function (d) { var b = drafBudget(); b[d.v].splice(+d.n, 1); b.ubah = true; App.isi(); },
  'bud.salin': function () { var a = geserBulan(S.budBulan, -1), t = S.budBulan; if (!Cermin.db.all('Budget_Kategori').some(function (r) { return r.bulan === a; })) { Pesan('Belum ada budget di ' + RH.namaBulan(a) + '.'); return; } S.budBulan = a; S.bud = null; var b = drafBudget(); S.budBulan = t; S.bud = Object.assign(b, { bulan: t, ubah: true }); App.isi(); Pesan('Disalin. Periksa lalu simpan.'); },
  'bud.simpan': function () { var b = drafBudget(); try { T('budget.simpan', { bulan: b.bulan, income: b.income, potongan: b.potongan, kategori: b.kategori }); S.bud = null; Pesan('Budget ' + RH.namaBulan(b.bulan) + ' disimpan'); } catch (e) { Pesan(e.message, 'galat'); } },
  'sav.baru': function (d) { formSaving(null, d.j); }, 'sav.gerak': function (d) { formGerak(d.v, d.j); },
  'sav.geser': function (d) { S.sav.bulan = geserBulan(S.sav.bulan, +d.n); if (S.sav.bulan >= kini().bulan && S.sav.bulan <= geserBulan(kini().bulan, 12) && RH.perluTerbit(Cermin.db, S.sav.bulan)) T('bill.terbit', { bulan: S.sav.bulan }); App.isi(); },
  'bill.baru': function () { formBill(); }, 'bill.ubah': function (d) { formBill(Cermin.db.get('Bills', d.v)); },
  'bill.lunas': function (d) {
    var b = Cermin.db.get('Bills', d.v); if (b.akun && Cermin.db.get('Akun', b.akun)) { T('bill.lunas', { id: b.id, lunas: 'YA', tanggal: kini().hari }); Pesan(b.nama + ' lunas, dicatat dari ' + namaAkun(b.akun)); return; }
    if (!akunOpsi().length) { formAkun(); return; } Lembar.buka({ judul: 'Bayar ' + b.nama, lebar: 'kecil', tombol: 'Tandai lunas', isi: F.pilih('akun', 'Bayar dari', '', akunOpsi()) + F.tgl('tanggal', 'Tanggal', kini().hari), simpan: function (x) { T('bill.lunas', { id: b.id, lunas: 'YA', tanggal: x.tanggal, akun: x.akun }); } });
  },
  'bill.batal': function (d) { var b = Cermin.db.get('Bills', d.v); Lembar.yakin('Batalkan lunas?', 'Transaksi pembayaran ' + b.nama + ' ' + rp(b.nominal) + ' ikut dihapus.', 'Batalkan lunas', function () { T('bill.lunas', { id: b.id, lunas: 'TIDAK' }); }); },
  'keg.jenis': function (d) { S.keg.jenis = d.v; App.isi(); }, 'keg.kini': function () { S.keg.t = kini().hari; App.isi(); },
  'keg.geser': function (d) { var n = +d.n, j = S.keg.jenis, t = S.keg.t; S.keg.t = j === 'Harian' ? RH.tambahHari(t, n) : j === 'Mingguan' ? RH.tambahHari(t, 7 * n) : geserBulan(t.slice(0, 7), n * (j === 'Tahunan' ? 12 : 1)) + '-01'; if (RH.kunciPeriode(j, S.keg.t) === RH.kunciPeriode(j, kini().hari)) S.keg.t = kini().hari; App.isi(); },
  'keg.baru': function () { formKegiatan(); }, 'keg.ubah': function (d) { formKegiatan(Cermin.db.get('Kegiatan', d.v)); },
  'target.baru': function () { formTarget(); }, 'target.ubah': function (d) { formTarget(Cermin.db.get('Target', d.v)); },
  'target.geser': function (d) { var k = RH.kunciPeriode(S.keg.jenis, S.keg.t), t = RH.target(Cermin.db, S.keg.jenis, k).filter(function (x) { return x.id === d.v; })[0], langkah = t.target >= 1000 ? Math.pow(10, Math.floor(Math.log10(t.target)) - 1) : t.target > 50 ? 5 : 1; T('target.capai', { id: d.v, kunci: k, tercapai: Math.max(0, t.tercapai + d.n * langkah) }); },
  'jurnal.lama': function () {
    var tampil = function (d) { return d.length ? d.map(function (j) { return '<article class="jl"><h3>' + RH.tgl(j.id, 'hari') + (j.mood ? ' <span class="lb">' + h(j.mood) + '</span>' : '') + '</h3><p>' + h(j.isi) + '</p></article>'; }).join('') : '<p class="redup">Tidak ada jurnal yang cocok.</p>'; }, lokal = function (q) { q = q.toLowerCase(); return Cermin.db.all('Jurnal').filter(function (j) { return !q || (j.isi + ' ' + j.mood + ' ' + RH.tgl(j.id, 'hari')).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return a.id < b.id ? 1 : -1; }); };
    Lembar.buka({ judul: 'Jurnal lama', isi: '<label class="cari penuh">' + ik('cari', 18) + '<input type="search" aria-label="Cari jurnal" placeholder="Cari kata atau tanggal, misalnya 12 Desember"></label><div id="jl">' + tampil(lokal('')) + '</div>' + (DEMO ? '' : '<button type="button" class="tb penuh" id="jlm">Cari di semua jurnal</button>'),
      siap: function (f) { var q = el('[type=search]', f), m = el('#jlm', f); q.oninput = function () { el('#jl', f).innerHTML = tampil(lokal(q.value)); }; if (m) m.onclick = function () { m.disabled = true; m.textContent = 'Mencari…'; Api.panggil('jurnal.cari', { q: q.value }).then(function (r) { el('#jl', f).innerHTML = tampil(r.daftar); }, function (e) { Pesan(e.message, 'galat'); }).then(function () { m.disabled = false; m.textContent = 'Cari di semua jurnal'; }); }; } });
  },
  'makan.baru': function () { formMakan(); }, 'makan.ubah': function (d) { formMakan(Cermin.db.get('Makan_Minum', d.v)); },
  'minum.geser': function (d) { var m = RH.minum(Cermin.db, kini().hari); T('minum.atur', { id: kini().hari, gelas: Math.max(0, m.gelas + +d.n), target: m.target }); },
  'minum.target': function () { Lembar.buka({ judul: 'Target minum', lebar: 'kecil', isi: F.isi('n', 'Gelas per hari', RH.minum(Cermin.db, kini().hari).target, { angka: 1, auto: 1 }), simpan: function (d) { var n = Math.min(40, Math.max(1, Math.round(RH.angka(d.n)) || 8)); T('setelan.simpan', { nilai: { TARGET_GELAS: String(n) } }); T('minum.atur', { id: kini().hari, gelas: RH.minum(Cermin.db, kini().hari).gelas, target: n }); } }); },
  'blj.geser': function (d) { var x = d.x, t = S.blj[x]; S.blj[x] = x === 'Bulanan' ? geserBulan(t.slice(0, 7), +d.n) + '-01' : RH.tambahHari(t, 7 * d.n); if (RH.periodeBelanja(x, S.blj[x]) === RH.periodeBelanja(x, kini().hari)) S.blj[x] = kini().hari; App.isi(); },
  'blj.budget': function (d) { var p = RH.periodeBelanja(d.v, S.blj[d.v]); Lembar.buka({ judul: 'Budget belanja ' + d.v.toLowerCase(), lebar: 'kecil', isi: F.uang('budget', RH.labelPeriode(d.v, p), RH.belanja(Cermin.db, d.v, p).budget, { auto: 1, kelas: 'besar' }), simpan: function (x) { T('belanja.budget', { daftar: d.v, periode: p, budget: x.budget }); } }); },
  'blj.baru': function (d) { formBarang(d.v); }, 'blj.ubah': function (d) { var r = Cermin.db.get('Belanja', d.v); if (r.idTransaksi) { Pesan('Barang ini sudah dicatat sebagai transaksi.'); return; } formBarang(null, r); },
  'blj.salin': function (d) { var p = RH.periodeBelanja(d.v, S.blj[d.v]); T('belanja.salin', { daftar: d.v, periode: p, dari: d.v === 'Bulanan' ? geserBulan(p, -1) : RH.kunciMinggu(RH.tambahHari(RH.seninDariKunci(p), -7)) }); Pesan('Daftar disalin'); },
  'blj.catat': function (d) { var p = RH.periodeBelanja(d.v, S.blj[d.v]), x = RH.belanja(Cermin.db, d.v, p), a = akunOpsi(); if (!a.length) { formAkun(); return; } Lembar.buka({ judul: 'Catat ' + x.nBelum + ' barang', lebar: 'kecil', tombol: 'Catat ' + rp(x.belumDicatat), isi: '<p>Menjadi satu transaksi keluar dengan kategori Belanja rumah.</p>' + F.pilih('akun', 'Bayar dari', Gudang.baca('akun') || a[0][0], a) + F.tgl('tanggal', 'Tanggal', kini().hari), simpan: function (y) { T('belanja.transaksi', { id: idBaru('TRX'), daftar: d.v, periode: p, akun: y.akun, tanggal: y.tanggal }); Pesan('Belanja dicatat'); } }); },
  'akun.baru': function () { formAkun(); }, 'akun.ubah': function (d) { formAkun(Cermin.db.get('Akun', d.v)); }, 'kat.baru': function (d) { formKategori(null, d.v); }, 'kat.ubah': function (d) { formKategori(Cermin.db.get('Kategori', d.v)); },
  'set.email': function () { Lembar.buka({ judul: 'Alamat email', lebar: 'kecil', isi: F.isi('EMAIL', 'Email', RH.setelan(Cermin.db, 'EMAIL'), { type: 'email', auto: 1, ac: 'email' }), simpan: function (d) { T('setelan.simpan', { nilai: { EMAIL: d.EMAIL } }); } }); },
  'set.tes': function (d, b) { b.disabled = true; (Antre.d.length ? Antre.kirim() : Promise.resolve()).then(function () { return Api.panggil('notif.tes'); }).then(function (r) { var g = r.hasil.filter(function (x) { return !x.ok; })[0]; Pesan(g ? g.kanal + ' gagal: ' + g.pesan : 'Tes terkirim lewat ' + r.hasil.map(function (x) { return x.kanal === 'WA' ? 'WhatsApp' : 'email'; }).join(' dan '), g ? 'galat' : ''); }, function (e) { Pesan(e.message, 'galat'); }).then(function () { b.disabled = false; }); },
  'set.wa': function () {
    var r = S.rahasia && S.rahasia.FONNTE_TOKEN; Lembar.buka({ judul: 'Atur WhatsApp', isi: '<p>Pengiriman memakai layanan Fonnte. Buat akun di fonnte.com, sambungkan nomor pengirim, lalu salin token perangkatnya ke sini.</p>' + F.isi('NO_WA', 'Nomor penerima', RH.setelan(Cermin.db, 'NO_WA'), { type: 'tel', ph: '081234567890', ac: 'tel' }) + F.isi('nilai', 'Token Fonnte', '', { type: 'password', ph: r && r.ada ? 'Sudah tersimpan: ' + r.tampil : 'Tempel token', ac: 'off', bantu: 'Disimpan di Script Properties, tidak pernah ditampilkan utuh. Kosongkan bila tidak diubah.' }),
      simpan: function (d) { T('setelan.simpan', { nilai: { NO_WA: d.NO_WA } }); if (!d.nilai) return true; return Api.panggil('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: d.nilai }).then(function (x) { S.rahasia = x; App.gambar(); Pesan('WhatsApp siap dipakai'); }); } });
  },
  'data.segar': function (d, b) { if (DEMO) { Pesan('Mode contoh tidak terhubung ke server.'); return; } b.disabled = true; Cermin.vers = {}; Sinkron.jalan(true).then(function () { Pesan('Data sudah sama dengan server'); App.gambar(); }, function (e) { Pesan(e.message, 'galat'); }).then(function () { b.disabled = false; }); },
  'data.unduh': function (d, b) {
    var susun = function (jur) { Ekspor.unduh(Ekspor.xlsx(Object.keys(RH.SKEMA).map(function (t) { var k = RH.SKEMA[t]; return { nama: t, kepala: k, baris: (t === 'Jurnal' && jur ? jur : Cermin.db.all(t)).map(function (r) { return k.map(function (c) { return RH.ANGKA[c] ? Number(r[c]) || 0 : r[c]; }); }) }; })), 'Cadangan Rekap Hidupku ' + kini().hari + '.xlsx'); Pesan('Semua data diunduh'); };
    if (DEMO) { susun(); return; } b.disabled = true; Api.panggil('jurnal.cari', { semua: true }).then(function (r) { susun(r.daftar); }, function (e) { Pesan(e.message, 'galat'); }).then(function () { b.disabled = false; });
  },
  'data.impor': function () {
    Lembar.buka({ judul: 'Impor dari spreadsheet lama', tombol: 'Periksa dulu', isi: '<p>Spreadsheet lama hanya dibaca. Tab dan nama kolomnya harus sama dengan aplikasi ini. Data yang sudah ada tidak digandakan.</p>' + F.isi('sumber', 'Tautan spreadsheet lama', '', { ph: 'https://docs.google.com/spreadsheets/d/…', auto: 1 }) + '<div id="imp"></div>',
      simpan: function (d, f) { var jalan = f.dataset.siap === d.sumber; return Api.panggil(jalan ? 'migrasi.jalankan' : 'migrasi.pindai', { sumber: d.sumber }, { batas: 300000 }).then(function (r) {
        if (jalan) { Pesan('Impor selesai'); Cermin.vers = {}; Sinkron.jalan(true); return true; } var n = r.tabel.reduce(function (a, x) { return a + x.baru + x.diperbarui; }, 0); el('#imp', f).innerHTML = r.tabel.length ? '<table class="tb-data"><thead><tr><th>Tab</th><th class="kn">Baru</th><th class="kn">Diperbarui</th><th class="kn">Dilewati</th></tr></thead><tbody>' + r.tabel.map(function (x) { return '<tr><td>' + h(x.tab) + '</td><td class="kn">' + x.baru + '</td><td class="kn">' + x.diperbarui + '</td><td class="kn">' + x.dilewati + '</td></tr>'; }).join('') + '</tbody></table>' + (n ? '<p>Tekan tombol sekali lagi untuk mengimpor ' + n + ' baris.</p>' : '<p>Semua data sudah ada.</p>') : '<p>Tidak ada data yang cocok di spreadsheet itu.</p>'; if (n) f.dataset.siap = d.sumber; return false; }); } });
  },
  'sandi.ganti': function () { Lembar.buka({ judul: 'Ganti sandi', lebar: 'kecil', tombol: 'Ganti sandi', isi: '<p>Perangkat lain akan diminta masuk lagi.</p>' + F.isi('lama', 'Sandi sekarang', '', { type: 'password', ac: 'current-password' }) + F.isi('baru', 'Sandi baru', '', { type: 'password', ac: 'new-password', bantu: 'Minimal 8 karakter, berisi huruf dan angka' }), simpan: function (d) { return Api.panggil('auth.gantiSandi', d).then(function (r) { Sesi.pasang(r.token); Pesan('Sandi diganti'); }); } }); },
  'app.muat': function () { location.reload(); },
  'app.pasang': function () { if (App.pasang) { App.pasang.prompt(); App.pasang = null; App.gambar(); } },
  'app.keluar': function () { if (DEMO) { location.href = location.pathname; return; } var n = Antre.d.length; Lembar.yakin('Keluar dari perangkat ini?', n ? n + ' perubahan belum terkirim dan akan hilang. Sambungkan internet dulu agar tersimpan.' : 'Salinan data di perangkat ini dihapus. Datamu di Google Sheets tetap aman.', 'Keluar', function () { Sesi.keluar(); }); }
};
/* ---------- Isian yang langsung bekerja ---------- */
var Ubah = {
  'tx.saring': function (e) { S.tx[e.name] = e.value; S.tx.n = 50; App.isi(); },
  'tx.cepatTipe': function (e) { var f = e.form; el('[name=kategori]', f).innerHTML = F.opsi(katOpsi(e.value), ''); },
  'keg.centang': function (e) { T('keg.centang', { id: e.dataset.v, tanggal: e.dataset.t, selesai: e.checked ? 'YA' : 'TIDAK' }); },
  'blj.centang': function (e) { T('belanja.centang', { id: e.dataset.v, dibeli: e.checked ? 'YA' : 'TIDAK' }); },
  'blj.stok': function (e) { if (e.dataset.v) T('stok.atur', { id: e.dataset.v, sisa: e.value }); },
  'set.saklar': function (e) { var o = {}; o[e.dataset.v] = e.checked ? 'YA' : 'TIDAK'; T('setelan.simpan', { nilai: o }); if (e.dataset.v === 'NOTIF_WA_AKTIF' && e.checked && !RH.setelan(Cermin.db, 'NO_WA')) Aksi['set.wa'](); },
  'set.nilai': function (e) { var o = {}; o[e.dataset.v] = e.value.replace('%', '').trim(); try { T('setelan.simpan', { nilai: o }); Pesan('Tersimpan'); } catch (x) { e.value = RH.setelan(Cermin.db, e.dataset.v); throw x; } },
  'jurnal.draf': function (e) { draf(e.form); }
};
var Ketik = {
  'tx.q': jeda2(function (e) { S.tx.q = e.value; S.tx.n = 50; App.isi(); }, 90),
  'jurnal.draf': function (e) { draf(e.form); }
};
['income', 'potongan', 'kategori'].forEach(function (j) { Ketik['bud.' + j] = function (e) { var b = drafBudget(), r = b[j][+e.dataset.n]; if (!r) return; r[e.name] = e.name === 'nama' ? e.value : RH.angka(e.value); b.ubah = true; App.isi(); }; });
function jeda2(fn, ms) { var t; return function (a) { clearTimeout(t); t = setTimeout(function () { fn(a); }, ms); }; }
var _drafNanti = jeda2(function (f) { var d = F.ambil(f); Gudang.tulis('draf', JSON.stringify({ id: kini().hari, mood: d.mood || '', isi: d.isi })); var x = el('.drf', f); if (x) x.textContent = 'Draf tersimpan di perangkat ini'; }, 400);
function draf(f) { _drafNanti(f); }
var Kirim = {
  'tx.cepat': function (f) { var d = F.ambil(f); if (!d.akun) return; T('tx.simpan', { id: idBaru('TRX'), tipe: d.tipe, nominal: d.nominal, kategori: d.kategori, akunAsal: d.tipe === 'Keluar' ? d.akun : '', akunTujuan: d.tipe === 'Masuk' ? d.akun : '', tanggal: kini().hari, catatan: d.catatan }); Gudang.tulis('akun', d.akun); el('[name=nominal]', f).value = ''; el('[name=catatan]', f).value = ''; el('[name=nominal]', f).focus(); S.tx.mode = 'bulan'; S.tx.bulan = kini().bulan; Pesan('Tercatat ' + d.nominal); },
  'jurnal.simpan': function (f) { var d = F.ambil(f); T('jurnal.simpan', { id: kini().hari, mood: d.mood || '', isi: d.isi }); setTimeout(function () { Gudang.hapus('draf'); App.gambar(); }, 450); Pesan('Jurnal disimpan'); }
};
function jaga(fn) { try { return fn(); } catch (e) { if (!e.code) console.error(e); Pesan(e.code ? e.message : 'Terjadi kesalahan. Coba lagi.', 'galat'); App.gambar(); } }
document.addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b || b.disabled) { if (e.target.id === 'lembar') Lembar.tutup(); return; } var f = Aksi[b.dataset.a]; if (!f) return; if (b.tagName === 'BUTTON') e.preventDefault(); jaga(function () { f(b.dataset, b, e); }); });
document.addEventListener('change', function (e) { var f = e.target.dataset && Ubah[e.target.dataset.c]; if (f) jaga(function () { f(e.target); }); });
document.addEventListener('input', function (e) { var f = e.target.dataset && Ketik[e.target.dataset.i]; if (f) jaga(function () { f(e.target); }); });
document.addEventListener('submit', function (e) { var n = e.target.dataset && e.target.dataset.f; if (!n) return; e.preventDefault(); var f = e.target; F.salah(f); try { Kirim[n](f); } catch (x) { if (!x.code) console.error(x); F.salah(f, x.kolom === 'akunAsal' || x.kolom === 'akunTujuan' ? { message: x.message, kolom: 'akun' } : x); } });
document.addEventListener('close', function (e) { if (e.target.id === 'lembar') { Lembar.o = null; e.target.innerHTML = ''; } }, true);
window.addEventListener('hashchange', function () { if (Lembar.o) Lembar.tutup(); if (document.body.dataset.layar === 'app') App.buka(); });

/* ---------- Pencocokan berkala: hanya saat aplikasi terlihat ---------- */
var _gerak = Date.now(); ['pointerdown', 'keydown'].forEach(function (n) { document.addEventListener(n, function () { _gerak = Date.now(); }, { passive: true }); });
document.addEventListener('visibilitychange', function () { if (document.hidden) { Cermin.simpan(); Antre.kirim(true); } else if (Api.token && Date.now() - Sinkron.terakhir > 20000) Sinkron.jalan().catch(function () { }); });
window.addEventListener('online', function () { Antre.gagal = 0; Antre.kirim(); Sinkron.jalan().catch(function () { }); });
setInterval(function () { if (document.hidden || !Api.token) return; if (Date.now() - Sinkron.terakhir > (Date.now() - _gerak < 120000 ? 60000 : 180000)) Sinkron.jalan().catch(function () { }); }, 15000);
var _hari = kini().hari; setInterval(function () { if (document.hidden) return; if (kini().hari !== _hari) { _hari = kini().hari; S.keg.t = _hari; S.blj = { Bulanan: _hari, Mingguan: _hari }; } if (!document.querySelector('#isi :focus')) App.gambar(); }, 60000);   // jam dan hari ikut berganti
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); App.pasang = e; App.gambar(); });
window.addEventListener('appinstalled', function () { App.pasang = null; App.gambar(); });

/* ---------- Mulai ---------- */
(function () {
  Cermin.kosong();
  if (DEMO) { Contoh.isi(); App.layar('app'); App.buka(); Antre.status(); }
  else if (ADA_SERVER && Sesi.pulihkan()) {                                                      // sudah pernah masuk: tampil dari perangkat, lalu cocokkan di latar
    var ada = Cermin.pulihkan(); App.layar('app'); App.buka(); Antre.status();
    Antre.kirim().then(function () { return Sinkron.jalan(); }).catch(function (e) { if (!ada && e.code !== 'AUTH_REQUIRED') { el('#isi').innerHTML = '<div class="kosong"><strong>Belum bisa memuat data</strong><p>' + h(e.message) + '</p><button class="tb utama" data-a="app.muat">Coba lagi</button></div>'; } });
  } else App.layar('masuk');
  if ('serviceWorker' in navigator && location.protocol === 'https:' && KONFIG.DEMO !== true) window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
})();
