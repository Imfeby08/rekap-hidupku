/* Logika.gs — aturan & hitungan aplikasi. MURNI: tidak menyentuh Sheets, DOM, atau jaringan.
   Berkas yang sama persis dipakai di browser (frontend/js/logika.js), sehingga hasil di layar dan di server selalu sama.
   Semua akses data lewat `db`: all(tab), get(tab,id), simpan(tab,baris), hapus(tab,id). */
var RH = (function () {
  'use strict';
  var L = {}, A = {};

  /* ---------- Struktur tabel: nama kolom = kunci objek. `angka` = kolom bertipe angka, lainnya teks. */
  L.SKEMA = {
    Transaksi: ['id', 'tanggal', 'tipe', 'kelompok', 'kategori', 'akunAsal', 'akunTujuan', 'nominal', 'catatan', 'struk', 'rujukan', 'dibuat', 'diubah'],
    Akun: ['id', 'nama', 'jenis', 'saldoAwal', 'urutan', 'aktif', 'dibuat', 'diubah'],
    Kategori: ['id', 'nama', 'kelompok', 'batas', 'urutan', 'aktif'],
    Budget_Income: ['id', 'bulan', 'nama', 'nominal', 'urutan'],
    Budget_Potongan: ['id', 'bulan', 'nama', 'nominal', 'urutan'],
    Budget_Kategori: ['id', 'bulan', 'nama', 'kelompok', 'persen', 'urutan'],
    Saving: ['id', 'jenis', 'nama', 'target', 'saldoAwal', 'tanggalTarget', 'setoran', 'akun', 'urutan', 'aktif', 'dibuat', 'diubah'],
    Bills_Master: ['id', 'nama', 'nominal', 'tanggalJatuh', 'akun', 'aktif', 'dibuat', 'diubah'],
    Bills: ['id', 'idMaster', 'bulan', 'nama', 'nominal', 'jatuhTempo', 'akun', 'status', 'idTransaksi', 'diubah'],
    Kegiatan: ['id', 'nama', 'jenis', 'golongan', 'tanggalMulai', 'jam', 'pengulangan', 'hari', 'tanggalSelesai', 'dibuat', 'diubah'],
    Kegiatan_Selesai: ['id', 'idKegiatan', 'tanggal', 'selesai'],
    Target: ['id', 'nama', 'periode', 'target', 'satuan', 'berulang', 'kunci', 'aktif'],
    Target_Capaian: ['id', 'idTarget', 'kunci', 'tercapai'],
    Jurnal: ['id', 'mood', 'isi', 'dibuat', 'diubah'],
    Makan_Minum: ['id', 'jam', 'jenis', 'menu', 'hari', 'aktif'],
    Minum_Harian: ['id', 'gelas', 'target'],
    Belanja: ['id', 'daftar', 'periode', 'nama', 'harga', 'dibeli', 'idTransaksi', 'urutan'],
    Belanja_Budget: ['id', 'daftar', 'periode', 'budget'],
    Stok: ['id', 'daftar', 'nama', 'sisa', 'penuh', 'satuan'],
    Pengaturan: ['id', 'nilai']
  };
  L.ANGKA = { nominal: 1, saldoAwal: 1, urutan: 1, batas: 1, persen: 1, target: 1, setoran: 1, tanggalJatuh: 1, tercapai: 1, gelas: 1, harga: 1, budget: 1, sisa: 1, penuh: 1 };
  L.SETELAN = {
    NAMA: '', EMAIL: '', NO_WA: '',
    NOTIF_EMAIL_AKTIF: 'YA', NOTIF_WA_AKTIF: 'TIDAK',
    N_BUDGET: 'YA', BATAS_PERSEN: '80',
    N_TAGIHAN: 'YA', JAM_TAGIHAN: '07.00',
    N_KEGIATAN: 'YA', MENIT_KEGIATAN: '30',
    N_BESOK: 'YA', JAM_BESOK: '20.00',
    TARGET_GELAS: '8'
  };
  L.KATEGORI_AWAL = [
    ['Makan & minum', 'Spending'], ['Belanja rumah', 'Spending'], ['Transportasi', 'Spending'], ['Kesehatan', 'Spending'], ['Hiburan', 'Spending'], ['Lainnya', 'Spending'],
    ['Gaji', 'Income'], ['Freelance', 'Income'], ['Bonus', 'Income'], ['Pemasukan lain', 'Income'],
    ['Pajak', 'Potongan'], ['BPJS', 'Potongan'], ['Zakat & sedekah', 'Potongan']
  ];
  L.JENIS_JADWAL = ['Harian', 'Mingguan', 'Bulanan', 'Tahunan'];
  L.MOOD = ['Senang', 'Biasa', 'Lelah', 'Sedih'];
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var HARI = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu'];
  L.BULAN = BULAN; L.HARI = HARI;

  /* ---------- Galat berkode: pesan ditampilkan ke pengguna, `kolom` menandai isian yang salah */
  function galat(pesan, kolom) { var e = new Error(pesan); e.code = 'VALIDATION'; e.kolom = kolom || ''; return e; }
  L.galat = galat;

  /* ---------- Tanggal: semua berupa teks yyyy-MM-dd supaya bebas masalah zona waktu */
  function dua(n) { return (n < 10 ? '0' : '') + n; }
  function kePenanda(t) { return new Date(Date.UTC(+t.slice(0, 4), +t.slice(5, 7) - 1, +t.slice(8, 10))); }
  function dariPenanda(d) { return d.getUTCFullYear() + '-' + dua(d.getUTCMonth() + 1) + '-' + dua(d.getUTCDate()); }
  L.tambahHari = function (t, n) { var d = kePenanda(t); d.setUTCDate(d.getUTCDate() + n); return dariPenanda(d); };
  L.selisihHari = function (a, b) { return Math.round((kePenanda(b) - kePenanda(a)) / 864e5); };
  L.hariKe = function (t) { var h = kePenanda(t).getUTCDay(); return h === 0 ? 7 : h; };          // 1 = Senin … 7 = Minggu
  L.akhirBulan = function (b) { return new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7), 0)).getUTCDate(); };
  L.tambahBulan = function (b, n) { var d = new Date(Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1 + n, 1)); return d.getUTCFullYear() + '-' + dua(d.getUTCMonth() + 1); };
  L.senin = function (t) { return L.tambahHari(t, 1 - L.hariKe(t)); };
  L.kunciMinggu = function (t) {                                                                 // ISO: 2026-W53
    var kamis = L.tambahHari(L.senin(t), 3), th = kamis.slice(0, 4), awal = L.senin(th + '-01-04');
    return th + '-W' + dua(Math.round(L.selisihHari(awal, L.senin(t)) / 7) + 1);
  };
  L.seninDariKunci = function (k) { return L.tambahHari(L.senin(k.slice(0, 4) + '-01-04'), (+k.slice(6) - 1) * 7); };
  L.kunciPeriode = function (jenis, t) { return jenis === 'Harian' ? t : jenis === 'Mingguan' ? L.kunciMinggu(t) : jenis === 'Bulanan' ? t.slice(0, 7) : t.slice(0, 4); };
  L.namaBulan = function (b, pendek) { var n = BULAN[+b.slice(5, 7) - 1]; return (pendek ? n.slice(0, 3) : n) + ' ' + b.slice(0, 4); };
  L.tgl = function (t, gaya) {                                                                   // 'pendek' 28 Des · 'hari' Senin, 28 Desember 2026
    if (!t) return ''; var h = +t.slice(8, 10), n = BULAN[+t.slice(5, 7) - 1];
    if (gaya === 'pendek') return h + ' ' + n.slice(0, 3);
    if (gaya === 'hari') return HARI[L.hariKe(t) - 1] + ', ' + h + ' ' + n + ' ' + t.slice(0, 4);
    return h + ' ' + n + ' ' + t.slice(0, 4);
  };
  L.labelPeriode = function (jenis, k) {
    if (jenis === 'Harian') return L.tgl(k, 'hari');
    if (jenis === 'Mingguan') { var s = L.seninDariKunci(k), m = L.tambahHari(s, 6); return L.tgl(s, 'pendek') + ' sampai ' + L.tgl(m, 'pendek') + ' ' + m.slice(0, 4); }
    return jenis === 'Bulanan' ? L.namaBulan(k) : 'Tahun ' + k;
  };
  L.menit = function (jam) { var m = /^(\d{1,2})[.:](\d{2})$/.exec(jam || ''); return m ? +m[1] * 60 + +m[2] : -1; };
  L.rapikanJam = function (j) { var n = L.menit(String(j || '').trim()); return n < 0 || n > 1439 ? '' : dua(Math.floor(n / 60)) + '.' + dua(n % 60); };

  /* ---------- Angka & uang */
  L.rp = function (n) { n = Math.round(Number(n) || 0); return (n < 0 ? '-' : '') + 'Rp' + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, '.'); };
  L.persen = function (n) { return String(Math.round((Number(n) || 0) * 10) / 10).replace('.', ',') + '%'; };
  L.desimal = function (n) { return String(Math.round((Number(n) || 0) * 100) / 100).replace('.', ','); };
  L.angka = function (v) {                                                                       // "Rp1.500.000" → 1500000 · "0,2" → 0.2
    if (typeof v === 'number') return isFinite(v) ? v : 0;
    var s = String(v == null ? '' : v).replace(/[^\d,.\-]/g, '');
    if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
    var n = parseFloat(s); return isFinite(n) ? n : 0;
  };
  var bulat = function (v) { return Math.round(L.angka(v)); };

  /* ---------- Bantuan kecil */
  function urut(r) { return r.sort(function (a, b) { return (a.urutan || 0) - (b.urutan || 0) || (a.nama < b.nama ? -1 : 1); }); }
  function aktif(r) { return r.aktif !== 'TIDAK'; }
  function jumlah(r, k) { return r.reduce(function (a, x) { return a + (Number(x[k]) || 0); }, 0); }
  L.setelan = function (db, k) { var r = db.get('Pengaturan', k); return r && r.nilai !== '' && r.nilai != null ? String(r.nilai) : (L.SETELAN[k] || ''); };
  L.akun = function (db, semua) { return urut(db.all('Akun').filter(function (r) { return semua || aktif(r); })); };
  L.kategori = function (db, kelompok) { return urut(db.all('Kategori').filter(function (r) { return aktif(r) && (!kelompok || r.kelompok === kelompok); })); };

  /* ================= KEUANGAN: HITUNGAN ================= */
  L.saldo = function (db) {
    var s = {}; db.all('Akun').forEach(function (a) { s[a.id] = Number(a.saldoAwal) || 0; });
    db.all('Transaksi').forEach(function (t) {
      var n = Number(t.nominal) || 0;
      if (t.akunAsal && s[t.akunAsal] !== undefined && t.tipe !== 'Masuk') s[t.akunAsal] -= n;
      if (t.akunTujuan && s[t.akunTujuan] !== undefined && t.tipe !== 'Keluar') s[t.akunTujuan] += n;
    });
    var daftar = L.akun(db).map(function (a) { return { id: a.id, nama: a.nama, jenis: a.jenis, saldo: s[a.id] }; });
    return { daftar: daftar, total: jumlah(daftar, 'saldo'), peta: s };
  };
  L.rekap = function (db, awalan) {                                                              // awalan '2026' atau '2026-12'
    var r = { masuk: 0, keluar: 0, spending: 0, bills: 0, potongan: 0, kategori: Object.create(null) };
    db.all('Transaksi').forEach(function (t) {
      if (t.tanggal.indexOf(awalan) !== 0) return; var n = Number(t.nominal) || 0;
      if (t.tipe === 'Masuk') r.masuk += n;
      else if (t.tipe === 'Keluar') {
        r.keluar += n;
        if (t.kelompok === 'Spending') { r.spending += n; r.kategori[t.kategori] = (r.kategori[t.kategori] || 0) + n; }
        else if (t.kelompok === 'Bills') r.bills += n; else if (t.kelompok === 'Potongan') r.potongan += n;
      }
    });
    r.selisih = r.masuk - r.keluar;
    r.daftarKategori = Object.keys(r.kategori).map(function (k) { return { nama: k, nominal: r.kategori[k], porsi: r.spending ? r.kategori[k] / r.spending * 100 : 0 }; })
      .sort(function (a, b) { return b.nominal - a.nominal; });
    return r;
  };
  L.rekapBulanan = function (db, tahun) {
    var o = BULAN.map(function (n, i) { return { bulan: tahun + '-' + dua(i + 1), nama: n.slice(0, 3), masuk: 0, keluar: 0 }; });
    db.all('Transaksi').forEach(function (t) {
      if (t.tanggal.slice(0, 4) !== tahun) return; var b = o[+t.tanggal.slice(5, 7) - 1]; if (!b) return;
      if (t.tipe === 'Masuk') b.masuk += Number(t.nominal) || 0; else if (t.tipe === 'Keluar') b.keluar += Number(t.nominal) || 0;
    });
    return o;
  };
  L.hitungBudget = function (income, potongan, kategori) {
    var ti = jumlah(income, 'nominal'), tp = jumlah(potongan, 'nominal'), net = ti - tp, tersebar = jumlah(kategori, 'persen');
    tersebar = Math.round(tersebar * 100) / 100;
    return {
      income: income.map(function (r) { return { nama: r.nama, nominal: r.nominal, porsi: ti ? r.nominal / ti * 100 : 0 }; }),
      potongan: potongan.map(function (r) { return { nama: r.nama, nominal: r.nominal, porsi: ti ? r.nominal / ti * 100 : 0 }; }),
      kategori: kategori.map(function (r) { return { nama: r.nama, kelompok: r.kelompok, persen: r.persen, nominal: net * r.persen / 100 }; }),
      totalIncome: ti, totalPotongan: tp, net: net, terpakai: tersebar, sisaPersen: Math.round((100 - tersebar) * 100) / 100, sisaNominal: net * (100 - tersebar) / 100, lebih: tersebar > 100
    };
  };
  L.budget = function (db, bulan) {
    var f = function (t) { return urut(db.all(t).filter(function (r) { return r.bulan === bulan; })); };
    var k = f('Budget_Kategori'); if (!k.length) return null;
    return L.hitungBudget(f('Budget_Income'), f('Budget_Potongan'), k);
  };
  L.budgetTerakhir = function (db, bulan) {                                                      // bulan terdekat sebelum `bulan` yang punya budget
    var b = ''; db.all('Budget_Kategori').forEach(function (r) { if (r.bulan < bulan && r.bulan > b) b = r.bulan; }); return b;
  };
  L.spending = function (db, bulan) {
    var r = L.rekap(db, bulan), b = L.budget(db, bulan), k = b && b.kategori.filter(function (x) { return x.kelompok === 'Spending'; })[0], batas = k ? k.nominal : 0;
    return { terpakai: r.spending, batas: batas, persen: batas > 0 ? r.spending / batas * 100 : 0, sisa: batas - r.spending, rekap: r };
  };
  L.saving = function (db, bulan, hari) {
    var gerak = {}, bulanIni = {};
    db.all('Transaksi').forEach(function (t) {
      if (t.kelompok !== 'Saving' || !t.rujukan) return; var n = (Number(t.nominal) || 0) * (t.kategori === 'Ambil' ? -1 : 1);
      gerak[t.rujukan] = (gerak[t.rujukan] || 0) + n; if (t.tanggal.slice(0, 7) === bulan) bulanIni[t.rujukan] = (bulanIni[t.rujukan] || 0) + n;
    });
    var semua = urut(db.all('Saving').filter(aktif)).map(function (s) {
      var isi = (Number(s.saldoAwal) || 0) + (gerak[s.id] || 0), t = Number(s.target) || 0, sisaBulan = 0;
      if (s.tanggalTarget && hari) sisaBulan = Math.max(0, (+s.tanggalTarget.slice(0, 4) - +hari.slice(0, 4)) * 12 + (+s.tanggalTarget.slice(5, 7) - +hari.slice(5, 7)));
      return { id: s.id, jenis: s.jenis, nama: s.nama, target: t, terkumpul: isi, persen: t > 0 ? Math.min(100, Math.max(0, isi / t * 100)) : 0, bulanIni: bulanIni[s.id] || 0,
        tanggalTarget: s.tanggalTarget, sisaBulan: sisaBulan, saran: t > isi && s.tanggalTarget ? Math.ceil((t - isi) / Math.max(1, sisaBulan)) : 0, setoran: Number(s.setoran) || 0, akun: s.akun };
    });
    var o = { semua: semua, total: jumlah(semua, 'terkumpul'), setoranBulan: jumlah(semua, 'bulanIni') };
    ['Sinking Fund', 'Financial Goals', 'Invest'].forEach(function (j) { var d = semua.filter(function (s) { return s.jenis === j; }); o[j] = { daftar: d, bulanIni: jumlah(d, 'bulanIni') }; });
    return o;
  };
  L.bills = function (db, bulan) {
    var d = db.all('Bills').filter(function (b) { return b.bulan === bulan && b.status !== 'Dihapus'; })
      .sort(function (a, b) { return (a.status === 'Lunas') - (b.status === 'Lunas') || (a.jatuhTempo < b.jatuhTempo ? -1 : 1); });
    var lunas = d.filter(function (b) { return b.status === 'Lunas'; });
    return { daftar: d, total: jumlah(d, 'nominal'), lunas: jumlah(lunas, 'nominal'), belum: jumlah(d, 'nominal') - jumlah(lunas, 'nominal'), nLunas: lunas.length, nBelum: d.length - lunas.length };
  };
  L.perluTerbit = function (db, bulan) { return db.all('Bills_Master').some(function (m) { return aktif(m) && !db.get('Bills', 'BIL-' + m.id + '-' + bulan); }); };

  /* ================= KEGIATAN: HITUNGAN ================= */
  L.terjadi = function (k, t) {
    if (t < k.tanggalMulai || (k.tanggalSelesai && t > k.tanggalSelesai)) return false;
    var h;
    switch (k.pengulangan) {
      case 'Harian': return true;
      case 'Mingguan': h = String(k.hari || L.hariKe(k.tanggalMulai)).split(','); return h.indexOf(String(L.hariKe(t))) >= 0;
      case 'Bulanan': return +t.slice(8) === Math.min(+k.tanggalMulai.slice(8), L.akhirBulan(t));
      case 'Tahunan': return t.slice(5, 7) === k.tanggalMulai.slice(5, 7) && +t.slice(8) === Math.min(+k.tanggalMulai.slice(8), L.akhirBulan(t));
      default: return t === k.tanggalMulai;
    }
  };
  function kejadian(db, k, t) { var s = db.get('Kegiatan_Selesai', k.id + '_' + t); return { id: k.id, tanggal: t, jam: k.jam, nama: k.nama, golongan: k.golongan, jenis: k.jenis, pengulangan: k.pengulangan, selesai: !!s && s.selesai === 'YA' }; }
  function urutJadwal(a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : (a.jam || '99') < (b.jam || '99') ? -1 : (a.jam || '99') > (b.jam || '99') ? 1 : a.nama < b.nama ? -1 : 1; }
  /* Jadwal tingkat tinggi ikut tampil di tingkat bawah: kegiatan "Bulanan" muncul di tampilan harian, mingguan, dan bulanan. */
  L.jadwal = function (db, jenis, t) {
    var tingkat = L.JENIS_JADWAL.indexOf(jenis), dari = t, n = 1, o = [];
    if (tingkat === 1) { dari = L.senin(t); n = 7; }
    if (tingkat === 2) { dari = t.slice(0, 7) + '-01'; n = L.akhirBulan(t); }
    if (tingkat === 3) { dari = t.slice(0, 4) + '-01-01'; n = L.selisihHari(dari, t.slice(0, 4) + '-12-31') + 1; }
    var sampai = L.tambahHari(dari, n - 1);
    var hari = []; for (var i = 0; i < n; i++) hari.push(L.tambahHari(dari, i));
    db.all('Kegiatan').forEach(function (k) {
      if (L.JENIS_JADWAL.indexOf(k.jenis) < tingkat || k.tanggalMulai > sampai || (k.tanggalSelesai && k.tanggalSelesai < dari)) return;
      if (!k.pengulangan || k.pengulangan === 'Sekali') { if (k.tanggalMulai >= dari) o.push(kejadian(db, k, k.tanggalMulai)); return; }
      hari.forEach(function (h) { if (L.terjadi(k, h)) o.push(kejadian(db, k, h)); });
    });
    return o.sort(urutJadwal);
  };
  L.berikutnya = function (db, hari, menit) {
    var d = L.jadwal(db, 'Harian', hari).filter(function (k) { return !k.selesai && (!k.jam || L.menit(k.jam) >= menit); });
    return d.filter(function (k) { return k.jam; })[0] || d[0] || null;
  };
  L.target = function (db, periode, kunci) {
    return db.all('Target').filter(function (t) { return aktif(t) && t.periode === periode && (t.berulang === 'YA' ? t.kunci <= kunci : t.kunci === kunci); }).map(function (t) {
      var c = db.get('Target_Capaian', t.id + '_' + kunci), n = c ? Number(c.tercapai) || 0 : 0;
      return { id: t.id, nama: t.nama, target: Number(t.target) || 0, satuan: t.satuan, tercapai: n, berulang: t.berulang, persen: t.target > 0 ? Math.min(100, n / t.target * 100) : 0 };
    });
  };
  L.makan = function (db, t) {
    var h = String(L.hariKe(t));
    return db.all('Makan_Minum').filter(function (m) { return aktif(m) && (!m.hari || String(m.hari).split(',').indexOf(h) >= 0); }).sort(function (a, b) { return a.jam < b.jam ? -1 : 1; });
  };
  L.minum = function (db, t) { var r = db.get('Minum_Harian', t); return { gelas: r ? Number(r.gelas) || 0 : 0, target: Number((r && r.target) || L.setelan(db, 'TARGET_GELAS')) || 8 }; };

  /* ================= BELANJA: HITUNGAN ================= */
  L.stokStatus = function (s) { var sisa = Number(s.sisa) || 0, p = s.penuh > 0 ? sisa / s.penuh * 100 : 0; return { persen: Math.min(100, p), label: sisa <= 0 ? 'Habis' : p <= 25 ? 'Menipis' : '' }; };
  L.idStok = function (daftar, nama) { return 'STK-' + (daftar === 'Bulanan' ? 'B' : 'M') + '-' + String(nama).trim().toLowerCase().replace(/[^a-z0-9]+/g, '-'); };
  L.belanja = function (db, daftar, periode) {
    var b = db.get('Belanja_Budget', daftar + '_' + periode), d = urut(db.all('Belanja').filter(function (r) { return r.daftar === daftar && r.periode === periode; }));
    var beli = d.filter(function (r) { return r.dibeli === 'YA'; }), t = jumlah(beli, 'harga'), bud = b ? Number(b.budget) || 0 : 0;
    return { daftar: d.map(function (r) { var s = db.get('Stok', L.idStok(daftar, r.nama)); return { id: r.id, nama: r.nama, harga: r.harga, dibeli: r.dibeli === 'YA', tercatat: !!r.idTransaksi, stok: s, status: s ? L.stokStatus(s) : { persen: 0, label: '' } }; }),
      budget: bud, terpakai: t, sisa: bud - t, persen: bud > 0 ? t / bud * 100 : 0, belumDicatat: jumlah(beli.filter(function (r) { return !r.idTransaksi; }), 'harga'), nBelum: beli.filter(function (r) { return !r.idTransaksi; }).length };
  };
  L.stokMenipis = function (db) { return db.all('Stok').map(function (s) { var x = L.stokStatus(s); return { id: s.id, nama: s.nama, daftar: s.daftar, label: x.label, persen: x.persen }; }).filter(function (s) { return s.label; }).sort(function (a, b) { return a.persen - b.persen; }); };
  L.periodeBelanja = function (daftar, t) { return daftar === 'Bulanan' ? t.slice(0, 7) : L.kunciMinggu(t); };

  /* ================= NOTIFIKASI: dipakai Dashboard dan pengirim email/WA ================= */
  L.notifBudget = function (db, hari) {
    var batas = Number(L.setelan(db, 'BATAS_PERSEN')) || 80, b = hari.slice(0, 7), s = L.spending(db, b), o = [];
    function cek(kunci, nama, pakai, total, ke) {
      if (!(total > 0) || pakai / total * 100 < batas) return; var sisa = total - pakai;
      o.push({ jenis: 'BUDGET', kunci: 'P80|' + kunci, judul: nama + ' sudah ' + L.persen(pakai / total * 100), isi: sisa >= 0 ? 'Sisa ' + L.rp(sisa) : 'Lewat ' + L.rp(-sisa), ke: ke });
    }
    cek('spending|' + b, 'Spending', s.terpakai, s.batas, 'transaksi');
    L.kategori(db, 'Spending').forEach(function (k) { cek('kat|' + k.id + '|' + b, k.nama, s.rekap.kategori[k.nama] || 0, Number(k.batas) || 0, 'transaksi'); });
    ['Bulanan', 'Mingguan'].forEach(function (d) { var p = L.periodeBelanja(d, hari), x = L.belanja(db, d, p); cek('blj|' + d + '|' + p, 'Belanja ' + d.toLowerCase(), x.terpakai, x.budget, 'belanja'); });
    return o;
  };
  L.notifTagihan = function (db, hari) {
    var batas = L.tambahHari(hari, 3);
    return db.all('Bills').filter(function (b) { return b.status !== 'Lunas' && b.status !== 'Dihapus' && b.jatuhTempo <= batas; }).sort(function (a, b) { return a.jatuhTempo < b.jatuhTempo ? -1 : 1; }).map(function (b) {
      var n = L.selisihHari(hari, b.jatuhTempo);
      return { jenis: 'TAGIHAN', kunci: 'TGH|' + b.id + '|' + hari, id: b.id, nama: b.nama, nominal: b.nominal, sisaHari: n, kapan: n < 0 ? 'lewat ' + -n + ' hari' : n === 0 ? 'hari ini' : n === 1 ? 'besok' : n + ' hari lagi' };
    });
  };
  L.notifKegiatan = function (db, hari, menit) {
    var jeda = Number(L.setelan(db, 'MENIT_KEGIATAN')) || 30;
    return L.jadwal(db, 'Harian', hari).filter(function (k) { var m = L.menit(k.jam); return !k.selesai && m >= menit && m - menit <= jeda; })
      .map(function (k) { return { jenis: 'KEGIATAN', kunci: 'KEG|' + k.id + '|' + hari, nama: k.nama, jam: k.jam, lagi: L.menit(k.jam) - menit }; });
  };
  L.besok = function (db, hari) {
    var b = L.tambahHari(hari, 1);
    return { tanggal: b, kegiatan: L.jadwal(db, 'Harian', b), makan: L.makan(db, b), tagihan: db.all('Bills').filter(function (x) { return x.jatuhTempo === b && x.status !== 'Lunas' && x.status !== 'Dihapus'; }) };
  };
  /* Daftar untuk lonceng dan empat kotak di Dashboard */
  L.notif = function (db, hari, menit) {
    var o = [], t = L.notifTagihan(db, hari), k = L.berikutnya(db, hari, menit), b = L.besok(db, hari);
    L.notifBudget(db, hari).forEach(function (x) { o.push({ jenis: 'BUDGET', judul: x.judul, isi: x.isi, ke: x.ke }); });
    if (t.length) o.push({ jenis: 'TAGIHAN', judul: t.length + ' tagihan belum dibayar', isi: t[0].nama + ' ' + (t[0].sisaHari < 0 ? t[0].kapan : 'jatuh tempo ' + t[0].kapan), ke: 'saving' });
    if (k && k.jam) { var lagi = L.menit(k.jam) - menit; o.push({ jenis: 'KEGIATAN', judul: lagi < 60 ? lagi + ' menit lagi' : 'Berikutnya ' + k.jam, isi: k.jam + ' ' + k.nama, ke: 'kegiatan' }); }
    if (b.kegiatan.length) o.push({ jenis: 'BESOK', judul: 'Besok ada ' + b.kegiatan.length + ' kegiatan', isi: (b.kegiatan[0].jam ? 'Mulai ' + b.kegiatan[0].jam + ', ' : '') + b.kegiatan[0].nama, ke: 'kegiatan' });
    return o;
  };

  /* ================= AKSI TULIS =================
     Aturan: periksa semua syarat dulu, baru menyimpan. ID datang dari pemanggil atau dibentuk pasti,
     sehingga aksi yang sama boleh dikirim ulang tanpa menghasilkan data ganda. */
  function wajib(p, k, pesan) { var v = p[k] == null ? '' : String(p[k]).trim(); if (!v) throw galat(pesan, k); return v; }
  function wajibId(p) { var v = wajib(p, 'id', 'ID data tidak ada.'); if (!/^[A-Za-z0-9_.|-]{1,90}$/.test(v)) throw galat('ID data tidak valid.'); return v; }
  function teks(v, maks) { return String(v == null ? '' : v).trim().slice(0, maks || 200); }
  function tanggal(p, k, pesan) { var v = wajib(p, k, pesan || 'Tanggal wajib diisi.'); if (!/^\d{4}-\d{2}-\d{2}$/.test(v) || dariPenanda(kePenanda(v)) !== v) throw galat('Tanggal tidak valid.', k); return v; }
  function bulan(p, k) { var v = wajib(p, k || 'bulan', 'Bulan wajib diisi.'); if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(v)) throw galat('Bulan tidak valid.', k); return v; }
  function pilih(v, daftar, pesan, k) { if (daftar.indexOf(v) < 0) throw galat(pesan, k); return v; }
  function positif(p, k, pesan) { var n = bulat(p[k]); if (!(n > 0)) throw galat(pesan, k); if (n > 1e13) throw galat('Nominal terlalu besar.', k); return n; }
  function akunAda(db, id, k, pesan) { if (!id) throw galat(pesan || 'Pilih akun dulu.', k); if (!db.get('Akun', id)) throw galat('Akun tidak ditemukan.', k); return id; }
  function hariList(v) { return String(v || '').split(',').filter(function (x) { return /^[1-7]$/.test(x); }).sort().join(','); }
  function gabung(lama, baru, c) { var o = {}; Object.keys(lama || {}).forEach(function (k) { o[k] = lama[k]; }); Object.keys(baru).forEach(function (k) { o[k] = baru[k]; }); if (c) { o.dibuat = (lama && lama.dibuat) || c.now; o.diubah = c.now; } return o; }

  A['tx.simpan'] = function (c, p) {
    var db = c.db, id = wajibId(p), lama = db.get('Transaksi', id), tipe = pilih(p.tipe, ['Masuk', 'Keluar', 'Pindah'], 'Pilih jenis transaksi.', 'tipe');
    var n = positif(p, 'nominal', 'Nominal wajib diisi.'), t = tanggal(p, 'tanggal'), asal = '', tujuan = '', kat = '', kel;
    var sav = lama && lama.kelompok === 'Saving';                                                  // setoran saving boleh punya satu akun saja
    if (sav) { if (tipe !== 'Pindah') throw galat('Jenis transaksi ini tidak bisa diubah karena terhubung ke saving.', 'tipe'); asal = p.akunAsal ? akunAda(db, p.akunAsal, 'akunAsal') : ''; tujuan = p.akunTujuan ? akunAda(db, p.akunTujuan, 'akunTujuan') : ''; if (!asal && !tujuan) throw galat('Pilih akun dulu.', 'akunAsal'); }
    if (!sav && tipe !== 'Masuk') asal = akunAda(db, p.akunAsal, 'akunAsal', tipe === 'Pindah' ? 'Pilih akun asal.' : 'Pilih akun dulu.');
    if (!sav && tipe !== 'Keluar') tujuan = akunAda(db, p.akunTujuan, 'akunTujuan', tipe === 'Pindah' ? 'Pilih akun tujuan.' : 'Pilih akun dulu.');
    if (lama && lama.rujukan && lama.tipe !== tipe) throw galat('Jenis transaksi ini tidak bisa diubah karena terhubung ke tagihan atau saving.', 'tipe');
    if (tipe === 'Pindah') { if (!sav && asal === tujuan) throw galat('Akun asal dan tujuan harus berbeda.', 'akunTujuan'); kel = sav ? 'Saving' : 'Pindah'; kat = sav ? lama.kategori : 'Pindah akun'; }
    else {
      kat = teks(wajib(p, 'kategori', 'Kategori wajib dipilih.'), 60);
      if (lama && lama.kelompok === 'Bills') kel = 'Bills';
      else { var k = db.all('Kategori').filter(function (x) { return x.nama === kat && (tipe === 'Masuk') === (x.kelompok === 'Income'); })[0]; kel = tipe === 'Masuk' ? 'Income' : k ? k.kelompok : 'Spending'; }
    }
    db.simpan('Transaksi', gabung(lama, { id: id, tanggal: t, tipe: tipe, kelompok: kel, kategori: kat, akunAsal: asal, akunTujuan: tujuan, nominal: n, catatan: teks(p.catatan), struk: lama ? lama.struk : '', rujukan: lama ? lama.rujukan : '' }, c));
  };
  A['tx.hapus'] = function (c, p) {
    var db = c.db, id = wajibId(p), t = db.get('Transaksi', id); if (!t) return;
    db.all('Bills').forEach(function (b) { if (b.idTransaksi === id) db.simpan('Bills', gabung(b, { status: 'Belum', idTransaksi: '', diubah: c.now })); });
    db.all('Belanja').forEach(function (b) { if (b.idTransaksi === id) db.simpan('Belanja', gabung(b, { idTransaksi: '' })); });
    db.hapus('Transaksi', id);
  };
  A['akun.simpan'] = function (c, p) {
    var id = wajibId(p), nama = teks(wajib(p, 'nama', 'Nama akun wajib diisi.'), 40), l = c.db.get('Akun', id);
    if (L.akun(c.db).some(function (a) { return a.id !== id && a.nama.toLowerCase() === nama.toLowerCase(); })) throw galat('Akun dengan nama itu sudah ada.', 'nama');
    c.db.simpan('Akun', gabung(l, { id: id, nama: nama, jenis: pilih(p.jenis, ['Bank', 'E-wallet', 'Tunai'], 'Pilih jenis akun.', 'jenis'), saldoAwal: bulat(p.saldoAwal), urutan: l ? l.urutan : c.db.all('Akun').length + 1, aktif: 'YA' }, c));
  };
  A['akun.hapus'] = function (c, p) {
    var id = wajibId(p), l = c.db.get('Akun', id); if (!l) return;
    if (c.db.all('Transaksi').some(function (t) { return t.akunAsal === id || t.akunTujuan === id; })) {
      if (Math.round(L.saldo(c.db).peta[id]) !== 0) throw galat('Saldo akun ini belum nol. Pindahkan dulu saldonya, lalu hapus.');
      c.db.simpan('Akun', gabung(l, { aktif: 'TIDAK' }, c));                                      // riwayat transaksi tetap utuh
    } else c.db.hapus('Akun', id);
  };
  A['kategori.simpan'] = function (c, p) {
    var db = c.db, id = wajibId(p), nama = teks(wajib(p, 'nama', 'Nama kategori wajib diisi.'), 40), kel = pilih(p.kelompok || 'Spending', ['Spending', 'Income', 'Potongan'], 'Kelompok tidak valid.'), l = db.get('Kategori', id);
    if (L.kategori(db, kel).some(function (k) { return k.id !== id && k.nama.toLowerCase() === nama.toLowerCase(); })) throw galat('Kategori itu sudah ada.', 'nama');
    if (l && l.nama !== nama) db.all('Transaksi').forEach(function (t) { if (t.kategori === l.nama && t.kelompok === l.kelompok) db.simpan('Transaksi', gabung(t, { kategori: nama })); });
    db.simpan('Kategori', gabung(l, { id: id, nama: nama, kelompok: kel, batas: Math.max(0, bulat(p.batas)), urutan: l ? l.urutan : db.all('Kategori').length + 1, aktif: 'YA' }));
  };
  A['kategori.hapus'] = function (c, p) { var l = c.db.get('Kategori', wajibId(p)); if (l) c.db.simpan('Kategori', gabung(l, { aktif: 'TIDAK' })); };

  A['budget.simpan'] = function (c, p) {
    var b = bulan(p), kat = (p.kategori || []).slice(0, 3).map(function (k, i) { var n = Math.round(L.angka(k.persen) * 100) / 100; if (n < 0 || n > 100) throw galat('Persentase harus 0 sampai 100.', 'persen' + i); return { nama: teks(wajib(k, 'nama', 'Nama kategori wajib diisi.'), 40), kelompok: ['Saving', 'Bills', 'Spending'][i], persen: n }; });
    if (kat.length !== 3) throw galat('Budget harus punya tiga kategori.');
    var lebih = Math.round((jumlah(kat, 'persen') - 100) * 100) / 100; if (lebih > 0) throw galat('Persentase kelebihan ' + L.persen(lebih) + '. Kurangi salah satu kategori.');
    function rapi(r) { return (r || []).slice(0, 40).map(function (x) { return { nama: teks(x.nama, 60), nominal: Math.max(0, bulat(x.nominal)) }; }).filter(function (x) { return x.nama || x.nominal; }).map(function (x) { return { nama: x.nama || 'Tanpa nama', nominal: x.nominal }; }); }
    function ganti(tab, kode, baris) {
      var pakai = {}; baris.forEach(function (r, i) { r.id = kode + '-' + b + '-' + (i + 1); r.bulan = b; r.urutan = i + 1; pakai[r.id] = 1; c.db.simpan(tab, r); });
      c.db.all(tab).filter(function (r) { return r.bulan === b && !pakai[r.id]; }).forEach(function (r) { c.db.hapus(tab, r.id); });
    }
    ganti('Budget_Income', 'INC', rapi(p.income)); ganti('Budget_Potongan', 'POT', rapi(p.potongan)); ganti('Budget_Kategori', 'KTB', kat);
  };

  A['saving.simpan'] = function (c, p) {
    var id = wajibId(p), l = c.db.get('Saving', id), jenis = pilih(p.jenis, ['Sinking Fund', 'Financial Goals', 'Invest'], 'Pilih jenis saving.', 'jenis');
    var r = { id: id, jenis: jenis, nama: teks(wajib(p, 'nama', 'Nama wajib diisi.'), 60), target: Math.max(0, bulat(p.target)), saldoAwal: Math.max(0, bulat(p.saldoAwal)), tanggalTarget: p.tanggalTarget ? tanggal(p, 'tanggalTarget') : '', setoran: Math.max(0, bulat(p.setoran)), akun: p.akun ? akunAda(c.db, p.akun, 'akun') : '', urutan: l ? l.urutan : c.db.all('Saving').length + 1, aktif: 'YA' };
    if (jenis !== 'Invest' && !r.target) throw galat('Target wajib diisi.', 'target');
    c.db.simpan('Saving', gabung(l, r, c));
  };
  A['saving.hapus'] = function (c, p) { var id = wajibId(p), l = c.db.get('Saving', id); if (!l) return; if (c.db.all('Transaksi').some(function (t) { return t.rujukan === id; })) c.db.simpan('Saving', gabung(l, { aktif: 'TIDAK' }, c)); else c.db.hapus('Saving', id); };
  A['saving.gerak'] = function (c, p) {                                                          // arah: Setor | Ambil
    var id = wajibId(p), s = c.db.get('Saving', p.idSaving), arah = pilih(p.arah, ['Setor', 'Ambil'], 'Pilih setor atau ambil.'), n = positif(p, 'nominal', 'Nominal wajib diisi.'), t = tanggal(p, 'tanggal'), a = akunAda(c.db, p.akun, 'akun');
    if (!s) throw galat('Saving tidak ditemukan.');
    if (arah === 'Ambil' && !c.db.get('Transaksi', id)) { var isi = L.saving(c.db, t.slice(0, 7)).semua.filter(function (x) { return x.id === s.id; })[0]; if (isi && n > isi.terkumpul) throw galat('Saldo hanya ' + L.rp(isi.terkumpul) + '.', 'nominal'); }
    c.db.simpan('Transaksi', gabung(c.db.get('Transaksi', id), { id: id, tanggal: t, tipe: 'Pindah', kelompok: 'Saving', kategori: arah, akunAsal: arah === 'Setor' ? a : s.akun || '', akunTujuan: arah === 'Setor' ? s.akun || '' : a, nominal: n, catatan: arah + ' ' + s.nama, struk: '', rujukan: s.id }, c));
  };

  A['bill.terbit'] = function (c, p) {
    var b = bulan(p);
    c.db.all('Bills_Master').filter(aktif).forEach(function (m) {
      var id = 'BIL-' + m.id + '-' + b; if (c.db.get('Bills', id)) return;
      c.db.simpan('Bills', { id: id, idMaster: m.id, bulan: b, nama: m.nama, nominal: Number(m.nominal) || 0, jatuhTempo: b + '-' + dua(Math.min(Math.max(1, Number(m.tanggalJatuh) || 1), L.akhirBulan(b))), akun: m.akun, status: 'Belum', idTransaksi: '', diubah: c.now });
    });
  };
  A['bill.simpan'] = function (c, p) {                                                           // berulang=YA: ikut dibuat setiap bulan
    var db = c.db, b = bulan(p), id = wajibId(p), l = db.get('Bills', id), nama = teks(wajib(p, 'nama', 'Nama tagihan wajib diisi.'), 60), n = positif(p, 'nominal', 'Nominal wajib diisi.'), j = tanggal(p, 'jatuhTempo', 'Jatuh tempo wajib diisi.'), a = p.akun ? akunAda(db, p.akun, 'akun') : '';
    if (j.slice(0, 7) !== b) throw galat('Jatuh tempo harus di ' + L.namaBulan(b) + '.', 'jatuhTempo');
    if (l && l.status === 'Lunas') throw galat('Batalkan lunas dulu sebelum mengubah tagihan ini.');
    var im = l ? l.idMaster : '', m = im ? db.get('Bills_Master', im) : null;
    if (p.berulang === 'YA') {
      if (!im) im = 'M' + id.replace(/^BIL-/, ''); m = db.get('Bills_Master', im);
      if (!m || p.semuaBulan === 'YA' || !aktif(m)) db.simpan('Bills_Master', gabung(m, { id: im, nama: nama, nominal: n, tanggalJatuh: +j.slice(8), akun: a, aktif: 'YA' }, c));
      if (!l) id = 'BIL-' + im + '-' + b;
    } else if (m && p.berulang === 'TIDAK') db.simpan('Bills_Master', gabung(m, { aktif: 'TIDAK' }, c));
    db.simpan('Bills', gabung(l, { id: id, idMaster: im, bulan: b, nama: nama, nominal: n, jatuhTempo: j, akun: a, status: 'Belum', idTransaksi: '', diubah: c.now }));
  };
  A['bill.hapus'] = function (c, p) {
    var l = c.db.get('Bills', wajibId(p)); if (!l) return; if (l.status === 'Lunas') throw galat('Batalkan lunas dulu sebelum menghapus tagihan ini.');
    if (l.idMaster) { c.db.simpan('Bills', gabung(l, { status: 'Dihapus', diubah: c.now })); if (p.semuaBulan === 'YA') { var m = c.db.get('Bills_Master', l.idMaster); if (m) c.db.simpan('Bills_Master', gabung(m, { aktif: 'TIDAK' }, c)); } }
    else c.db.hapus('Bills', l.id);
  };
  A['bill.lunas'] = function (c, p) {
    var db = c.db, l = db.get('Bills', wajibId(p)); if (!l) throw galat('Tagihan tidak ditemukan.');
    var it = 'TRX-' + l.id;
    if (p.lunas === 'YA') {
      var a = akunAda(db, p.akun || l.akun, 'akun', 'Pilih akun untuk membayar.'), t = tanggal(p, 'tanggal');
      db.simpan('Transaksi', gabung(db.get('Transaksi', it), { id: it, tanggal: t, tipe: 'Keluar', kelompok: 'Bills', kategori: 'Tagihan', akunAsal: a, akunTujuan: '', nominal: l.nominal, catatan: l.nama, struk: '', rujukan: l.id }, c));
      db.simpan('Bills', gabung(l, { status: 'Lunas', idTransaksi: it, akun: a, diubah: c.now }));
    } else { db.hapus('Transaksi', it); db.simpan('Bills', gabung(l, { status: 'Belum', idTransaksi: '', diubah: c.now })); }
  };

  A['keg.simpan'] = function (c, p) {
    var id = wajibId(p), l = c.db.get('Kegiatan', id), m = tanggal(p, 'tanggalMulai'), u = pilih(p.pengulangan || 'Sekali', ['Sekali'].concat(L.JENIS_JADWAL), 'Pilih pengulangan.', 'pengulangan'), jam = p.jam ? L.rapikanJam(p.jam) : '', s = p.tanggalSelesai ? tanggal(p, 'tanggalSelesai') : '';
    if (p.jam && !jam) throw galat('Jam ditulis seperti 08.00.', 'jam'); if (s && s < m) throw galat('Tanggal selesai harus setelah tanggal mulai.', 'tanggalSelesai');
    c.db.simpan('Kegiatan', gabung(l, { id: id, nama: teks(wajib(p, 'nama', 'Nama kegiatan wajib diisi.'), 120), jenis: pilih(p.jenis, L.JENIS_JADWAL, 'Pilih jadwal.', 'jenis'), golongan: pilih(p.golongan, ['Pekerjaan', 'Pribadi', 'Belajar'], 'Pilih golongan.', 'golongan'), tanggalMulai: m, jam: jam, pengulangan: u, hari: u === 'Mingguan' ? hariList(p.hari) || String(L.hariKe(m)) : '', tanggalSelesai: u === 'Sekali' ? '' : s }, c));
  };
  A['keg.hapus'] = function (c, p) { var id = wajibId(p); c.db.all('Kegiatan_Selesai').filter(function (s) { return s.idKegiatan === id; }).forEach(function (s) { c.db.hapus('Kegiatan_Selesai', s.id); }); c.db.hapus('Kegiatan', id); };
  A['keg.centang'] = function (c, p) { var id = wajibId(p), t = tanggal(p, 'tanggal'); if (!c.db.get('Kegiatan', id)) throw galat('Kegiatan tidak ditemukan.'); c.db.simpan('Kegiatan_Selesai', { id: id + '_' + t, idKegiatan: id, tanggal: t, selesai: p.selesai === 'YA' ? 'YA' : 'TIDAK' }); };
  A['target.simpan'] = function (c, p) {
    var id = wajibId(p), l = c.db.get('Target', id), n = L.angka(p.target); if (!(n > 0)) throw galat('Angka target wajib diisi.', 'target');
    c.db.simpan('Target', gabung(l, { id: id, nama: teks(wajib(p, 'nama', 'Nama target wajib diisi.'), 80), periode: pilih(p.periode, L.JENIS_JADWAL, 'Pilih periode.', 'periode'), target: n, satuan: teks(p.satuan, 20), berulang: p.berulang === 'YA' ? 'YA' : 'TIDAK', kunci: l ? l.kunci : wajib(p, 'kunci', 'Periode wajib diisi.'), aktif: 'YA' }));
  };
  A['target.hapus'] = function (c, p) { var l = c.db.get('Target', wajibId(p)); if (l) c.db.simpan('Target', gabung(l, { aktif: 'TIDAK' })); };
  A['target.capai'] = function (c, p) { var id = wajibId(p), k = wajib(p, 'kunci', 'Periode wajib diisi.'); if (!c.db.get('Target', id)) throw galat('Target tidak ditemukan.'); c.db.simpan('Target_Capaian', { id: id + '_' + k, idTarget: id, kunci: k, tercapai: Math.max(0, L.angka(p.tercapai)) }); };
  A['jurnal.simpan'] = function (c, p) {
    var t = tanggal(p, 'id'), l = c.db.get('Jurnal', t), isi = String(p.isi == null ? '' : p.isi).slice(0, 20000);
    if (!isi.trim() && !p.mood) throw galat('Tulis sesuatu atau pilih suasana hati dulu.', 'isi');
    c.db.simpan('Jurnal', gabung(l, { id: t, mood: p.mood ? pilih(p.mood, L.MOOD, 'Suasana hati tidak valid.') : '', isi: isi }, c));
  };
  A['makan.simpan'] = function (c, p) {
    var id = wajibId(p), j = L.rapikanJam(p.jam); if (!j) throw galat('Jam ditulis seperti 07.00.', 'jam');
    c.db.simpan('Makan_Minum', gabung(c.db.get('Makan_Minum', id), { id: id, jam: j, jenis: teks(wajib(p, 'jenis', 'Jenis wajib diisi.'), 30), menu: teks(p.menu, 120), hari: hariList(p.hari), aktif: 'YA' }));
  };
  A['makan.hapus'] = function (c, p) { c.db.hapus('Makan_Minum', wajibId(p)); };
  A['minum.atur'] = function (c, p) { var t = tanggal(p, 'id'), g = Math.min(40, Math.max(0, bulat(p.gelas))), n = Math.min(40, Math.max(1, bulat(p.target) || 8)); c.db.simpan('Minum_Harian', { id: t, gelas: g, target: n }); };

  function daftarBelanja(p) { return pilih(p.daftar, ['Bulanan', 'Mingguan'], 'Pilih daftar belanja.', 'daftar'); }
  function periodeBelanja(d, p) { var v = wajib(p, 'periode', 'Periode wajib diisi.'); if (!(d === 'Bulanan' ? /^\d{4}-\d{2}$/ : /^\d{4}-W\d{2}$/).test(v)) throw galat('Periode tidak valid.'); return v; }
  A['belanja.simpan'] = function (c, p) {
    var db = c.db, id = wajibId(p), d = daftarBelanja(p), per = periodeBelanja(d, p), l = db.get('Belanja', id), nama = teks(wajib(p, 'nama', 'Nama barang wajib diisi.'), 60), penuh = L.angka(p.penuh) || 1, ids = L.idStok(d, nama), s = db.get('Stok', ids);
    if (l && l.idTransaksi) throw galat('Barang ini sudah dicatat sebagai transaksi.');
    db.simpan('Belanja', gabung(l, { id: id, daftar: d, periode: per, nama: nama, harga: Math.max(0, bulat(p.harga)), dibeli: l ? l.dibeli : 'TIDAK', idTransaksi: '', urutan: l ? l.urutan : db.all('Belanja').length + 1 }));
    db.simpan('Stok', { id: ids, daftar: d, nama: nama, sisa: p.sisa === '' || p.sisa == null ? (s ? s.sisa : 0) : Math.max(0, L.angka(p.sisa)), penuh: Math.max(0.01, penuh), satuan: teks(p.satuan, 12) || 'buah' });
  };
  A['belanja.hapus'] = function (c, p) {
    var l = c.db.get('Belanja', wajibId(p)); if (!l) return; if (l.idTransaksi) throw galat('Barang ini sudah dicatat. Hapus transaksinya dulu.');
    c.db.hapus('Belanja', l.id); if (!c.db.all('Belanja').some(function (b) { return b.daftar === l.daftar && b.nama === l.nama; })) c.db.hapus('Stok', L.idStok(l.daftar, l.nama));
  };
  A['belanja.centang'] = function (c, p) { var l = c.db.get('Belanja', wajibId(p)); if (!l) throw galat('Barang tidak ditemukan.'); if (l.idTransaksi) throw galat('Barang ini sudah dicatat sebagai transaksi.'); c.db.simpan('Belanja', gabung(l, { dibeli: p.dibeli === 'YA' ? 'YA' : 'TIDAK' })); };
  A['belanja.budget'] = function (c, p) { var d = daftarBelanja(p), per = periodeBelanja(d, p); c.db.simpan('Belanja_Budget', { id: d + '_' + per, daftar: d, periode: per, budget: Math.max(0, bulat(p.budget)) }); };
  A['belanja.salin'] = function (c, p) {
    var db = c.db, d = daftarBelanja(p), ke = periodeBelanja(d, p), dari = wajib(p, 'dari', 'Periode asal wajib diisi.'), ada = {}, n = 0;
    db.all('Belanja').forEach(function (r) { if (r.daftar === d && r.periode === ke) { ada[r.nama] = 1; n = Math.max(n, r.urutan || 0); } });
    urut(db.all('Belanja').filter(function (r) { return r.daftar === d && r.periode === dari && !ada[r.nama]; })).forEach(function (r) { n++; db.simpan('Belanja', { id: 'BLJ-' + ke + '-' + L.idStok(d, r.nama).slice(4), daftar: d, periode: ke, nama: r.nama, harga: r.harga, dibeli: 'TIDAK', idTransaksi: '', urutan: n }); });
    var b = db.get('Belanja_Budget', d + '_' + dari); if (b && !db.get('Belanja_Budget', d + '_' + ke)) db.simpan('Belanja_Budget', { id: d + '_' + ke, daftar: d, periode: ke, budget: b.budget });
  };
  A['belanja.transaksi'] = function (c, p) {
    var db = c.db, id = wajibId(p), d = daftarBelanja(p), per = periodeBelanja(d, p), a = akunAda(db, p.akun, 'akun'), t = tanggal(p, 'tanggal'); if (db.get('Transaksi', id)) return;
    var r = db.all('Belanja').filter(function (x) { return x.daftar === d && x.periode === per && x.dibeli === 'YA' && !x.idTransaksi; }), n = jumlah(r, 'harga');
    if (!r.length || !(n > 0)) throw galat('Centang barang yang sudah dibeli dulu.');
    db.simpan('Transaksi', gabung(null, { id: id, tanggal: t, tipe: 'Keluar', kelompok: 'Spending', kategori: 'Belanja rumah', akunAsal: a, akunTujuan: '', nominal: n, catatan: 'Belanja ' + d.toLowerCase() + ' (' + r.length + ' barang)', struk: '', rujukan: '' }, c));
    r.forEach(function (x) { db.simpan('Belanja', gabung(x, { idTransaksi: id })); });
  };
  A['stok.atur'] = function (c, p) { var l = c.db.get('Stok', wajibId(p)); if (!l) throw galat('Stok tidak ditemukan.'); c.db.simpan('Stok', gabung(l, { sisa: Math.max(0, L.angka(p.sisa)) })); };
  A['setelan.simpan'] = function (c, p) {
    var o = p.nilai || {}, k = Object.keys(o);
    k.forEach(function (x) {
      if (L.SETELAN[x] === undefined) throw galat('Pengaturan "' + x + '" tidak dikenal.');
      var v = teks(o[x], 200);
      if (/^JAM_/.test(x)) { v = L.rapikanJam(v); if (!v) throw galat('Jam ditulis seperti 07.00.', x); }
      if (x === 'BATAS_PERSEN' && !(+v >= 1 && +v <= 100)) throw galat('Batas harus 1 sampai 100.', x);
      if (x === 'MENIT_KEGIATAN' && !(+v >= 5 && +v <= 720)) throw galat('Isi 5 sampai 720 menit.', x);
      if (x === 'EMAIL' && v && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) throw galat('Alamat email tidak valid.', x);
      if (x === 'NO_WA' && v) { v = L.hp08(v); if (!v) throw galat('Nomor WhatsApp ditulis seperti 081234567890.', x); }
      o[x] = v;
    });
    k.forEach(function (x) { c.db.simpan('Pengaturan', { id: x, nilai: o[x] }); });
  };
  L.hp08 = function (v) { var s = String(v || '').replace(/\D/g, ''); if (s.indexOf('62') === 0) s = '0' + s.slice(2); if (s.charAt(0) === '8') s = '0' + s; return /^08\d{7,12}$/.test(s) ? s : ''; };
  L.hp62 = function (v) { var s = L.hp08(v); return s ? '62' + s.slice(1) : ''; };

  /* Struk hanya diisi server setelah foto tersimpan di Drive */
  A['tx.struk'] = function (c, p) { var l = c.db.get('Transaksi', wajibId(p)); if (!l) throw galat('Transaksi tidak ditemukan.'); c.db.simpan('Transaksi', gabung(l, { struk: /^[\w-]{10,80}$/.test(p.struk || '') ? p.struk : '' }, c)); };

  L.A = A;
  L.jalankan = function (c, aksi, p) { var f = Object.prototype.hasOwnProperty.call(A, aksi) && A[aksi]; if (!f) throw galat('Aksi "' + aksi + '" tidak dikenal.'); return f(c, p || {}); };
  return L;
})();
if (typeof module !== 'undefined') module.exports = RH;
