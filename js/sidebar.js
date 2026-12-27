/* sidebar.js · sidebar statis + submenu dropdown, tanpa pustaka.
 * var sb = Sidebar.pasang({ kunci:'app', nama, logo, menu, utamaHp:['beranda',…], ke:function(href){…} });
 * menu: [{ id, label, ikon:'<svg…>', href, lencana, bawah:true, sub:[{ id, label, ikon, href }], aksi:function(){} }]
 * sisip: HTML tepercaya (opsional) di antara daftar menu dan menu bawah
 * Menu yang boleh dilihat peran sudah disaring server; komponen ini hanya menggambar.
 * sb.tandai('data', 'murid') setiap pindah halaman · sb.lencana('tagihan', 3) · sb.menu(daftarBaru) */
(function (w) {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }); };
  var G = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + '</svg>'; };
  var PANAH = G('<path d="m6 9 6 6 6-6"/>').replace('<svg', '<svg class="panah"'), KIRI = G('<path d="m15 18-6-6 6-6"/>'), LAIN = G('<path d="M5 12h.01M12 12h.01M19 12h.01"/>');

  function pasang(op) {
    var bingkai = document.querySelector('.bingkai'), el = bingkai.querySelector('.sidebar'), hp = document.querySelector('.nav-bawah');
    var K = 'sb_' + (op.kunci || 'app'), menu = op.menu, kini = { id: '', sub: '' }, buka = {}, lembar = null, mqTab = matchMedia('(min-width: 768px) and (max-width: 1023px)');
    var ke = op.ke || function (h) { location.href = h; };
    function baca(k) { try { return JSON.parse(localStorage.getItem(K + k)); } catch (e) { return null; } }
    function simpan(k, v) { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) { /* mode privat */ } }
    buka = baca('_buka') || {};
    var maunya = baca('_ciut') === true;
    function ciut() { return bingkai.classList.contains('ciut'); }
    function terapkanCiut() { bingkai.classList.toggle('ciut', mqTab.matches || maunya); var c = el.querySelector('.sb-ciut'); if (c) { c.setAttribute('aria-expanded', String(!ciut())); c.setAttribute('aria-label', ciut() ? 'Lebarkan menu' : 'Ciutkan menu'); } sinkron(); }
    function cari(id) { return menu.filter(function (m) { return m.id === id; })[0]; }
    function lencana(m) { return m.lencana ? '<span class="lencana">' + esc(m.lencana) + '</span>' : ''; }
    function butir(m, awal) {
      var isi = (m.ikon || '') + '<span class="lbl">' + esc(m.label) + '</span>' + lencana(m), t = ' title="' + esc(m.label) + '" aria-label="' + esc(m.label + (m.lencana ? ', ' + m.lencana + ' baru' : '')) + '"';
      if (m.sub && m.sub.length) return '<div class="sb-grup" data-g="' + esc(m.id) + '"><button type="button" class="sb-item" data-grup="' + esc(m.id) + '" aria-expanded="false" aria-controls="' + awal + esc(m.id) + '"' + t + '>' + isi + PANAH + '</button><div class="sb-sub" id="' + awal + esc(m.id) + '" hidden>' +
        m.sub.map(function (s) { return '<a href="' + esc(s.href) + '" data-sub="' + esc(s.id) + '" title="' + esc(s.label) + '">' + (s.ikon || '') + '<span class="lbl">' + esc(s.label) + '</span></a>'; }).join('') + '</div></div>';
      return m.aksi ? '<button type="button" class="sb-item" data-aksi="' + esc(m.id) + '"' + t + '>' + isi + '</button>' : '<a class="sb-item" href="' + esc(m.href) + '" data-m="' + esc(m.id) + '"' + t + '>' + isi + '</a>';
    }
    function gambar() {
      var nav = el.querySelector('.sb-nav'), y = nav ? nav.scrollTop : 0;      // posisi gulir menu dipertahankan saat digambar ulang
      el.innerHTML = '<div class="sb-brand">' + (op.logo || '') + '<b>' + esc(op.nama) + '</b><button type="button" class="sb-ciut">' + KIRI + '</button></div><nav class="sb-nav" aria-label="Menu utama">' +
        menu.filter(function (m) { return !m.bawah; }).map(function (m) { return butir(m, 'sbs-'); }).join('') + '</nav>' + (op.sisip || '') + '<div class="sb-bawah">' + menu.filter(function (m) { return m.bawah; }).map(function (m) { return butir(m, 'sbs-'); }).join('') + '</div>';
      el.querySelector('.sb-nav').scrollTop = y;
      if (hp) hp.innerHTML = (op.utamaHp || menu.slice(0, 4).map(function (m) { return m.id; })).map(cari).filter(Boolean).map(function (m) {
        var i = (m.ikon || '') + '<span>' + esc(m.labelHp || m.label) + '</span>' + lencana(m); return m.sub ? '<button type="button" data-lembar="' + esc(m.id) + '" data-m="' + esc(m.id) + '">' + i + '</button>' : '<a href="' + esc(m.href) + '" data-m="' + esc(m.id) + '">' + i + '</a>'; }).join('') + '<button type="button" data-lembar="" aria-haspopup="dialog">' + LAIN + '<span>Lainnya</span></button>';
      terapkanCiut();
    }
    function setGrup(g, v) { g.querySelector('.sb-sub').hidden = !v; g.querySelector('[data-grup]').setAttribute('aria-expanded', String(v)); }
    /* tampilkan keadaan: menu aktif, submenu aktif, grup terbuka. Mode ciut: semua panel tertutup */
    function sinkron(akar) {
      (akar ? [akar] : [el, hp]).forEach(function (a) { if (!a) return;
        a.querySelectorAll('[data-m],[data-grup]').forEach(function (x) { var on = (x.dataset.m || x.dataset.grup) === kini.id; x.classList.toggle('aktif', on); if (on && x.dataset.m && x.tagName === 'A') x.setAttribute('aria-current', 'page'); else x.removeAttribute('aria-current'); });
        a.querySelectorAll('.sb-grup').forEach(function (g) {
          g.querySelectorAll('[data-sub]').forEach(function (s) { var on = g.dataset.g === kini.id && s.dataset.sub === kini.sub; s.classList.toggle('aktif', on); if (on) s.setAttribute('aria-current', 'page'); else s.removeAttribute('aria-current'); });
          setGrup(g, akar ? g.dataset.g === (akar.dataset.buka || kini.id) : !ciut() && !!buka[g.dataset.g]);
        });
      });
    }
    function perlihatkan(g) {                                                    // submenu yang baru dibuka digulirkan sampai terlihat
      var n = el.querySelector('.sb-nav'); if (!n.contains(g)) return; var a = g.getBoundingClientRect(), b = n.getBoundingClientRect();
      var geser = Math.min(a.bottom - b.bottom, a.top - b.top); if (geser > 0) n.scrollBy({ top: geser, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function tutupPanel(fokus) { if (!ciut()) return; el.querySelectorAll('.sb-grup').forEach(function (g) { if (!g.querySelector('.sb-sub').hidden) { setGrup(g, false); if (fokus) g.querySelector('[data-grup]').focus(); } }); }

    el.addEventListener('click', function (e) {
      if (e.target.closest('.sb-ciut')) { maunya = !maunya; simpan('_ciut', maunya); terapkanCiut(); return; }
      var a = e.target.closest('[data-aksi]'); if (a) return cari(a.dataset.aksi).aksi();
      if (e.target.closest('a')) return tutupPanel();
      var b = e.target.closest('[data-grup]'); if (!b) return;
      var g = b.parentNode, id = b.dataset.grup, m = cari(id), sub = g.querySelector('.sb-sub'), tutup = sub.hidden;
      if (ciut()) {
        tutupPanel(); setGrup(g, tutup); if (!tutup) return;
        var r = b.getBoundingClientRect(); sub.style.left = r.right + 10 + 'px'; sub.style.top = Math.max(12, Math.min(r.top, innerHeight - sub.offsetHeight - 12)) + 'px'; (sub.querySelector('.aktif') || sub.querySelector('a')).focus(); return;
      }
      /* di luar grup: selalu buka + pindah ke submenu terakhir. Sudah di dalam grup: buka/tutup saja */
      var luar = kini.id !== id; buka[id] = luar ? true : tutup; simpan('_buka', buka); setGrup(g, buka[id]); if (buka[id]) perlihatkan(g);
      if (luar) { var t = baca('_akhir') || {}, s = m.sub.filter(function (x) { return x.id === t[id]; })[0] || m.sub[0]; ke(s.href); }
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('.sb-grup')) tutupPanel(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') tutupPanel(true); });
    el.addEventListener('scroll', function () { tutupPanel(); }, true);
    mqTab.addEventListener('change', terapkanCiut);

    if (hp) hp.addEventListener('click', function (e) {
      var b = e.target.closest('[data-lembar]'); if (!b) return;
      var satu = b.dataset.lembar, utama = op.utamaHp || [], isi = satu ? [cari(satu)] : menu.filter(function (m) { return utama.indexOf(m.id) < 0 || m.sub; });
      lembar = document.createElement('dialog'); lembar.className = 'sb-lembar'; lembar.setAttribute('aria-label', satu ? cari(satu).label : 'Menu lainnya'); lembar.dataset.buka = satu || '';
      lembar.innerHTML = isi.map(function (m) { return butir(m, 'sbl-'); }).join(''); document.body.appendChild(lembar); sinkron(lembar); lembar.showModal();
      lembar.onclick = function (x) {
        var g = x.target.closest('[data-grup]'), k = x.target.closest('[data-aksi]');
        if (g) return setGrup(g.parentNode, g.getAttribute('aria-expanded') !== 'true');
        if (x.target === lembar || x.target.closest('a') || k) lembar.close(); if (k) cari(k.dataset.aksi).aksi();
      };
      lembar.onclose = function () { this.remove(); };
    });

    gambar();
    return {
      tandai: function (id, sub) {
        var pindah = kini.id !== id; kini = { id: id, sub: sub || '' };
        if (sub) { var t = baca('_akhir') || {}; t[id] = sub; simpan('_akhir', t); if (pindah) buka[id] = true; }   // buka otomatis dari tautan langsung/F5
        sinkron(); var g = pindah && sub && !ciut() && el.querySelector('.sb-nav [data-g="' + id + '"]'); if (g) perlihatkan(g);
      },
      lencana: function (id, n) { var m = cari(id); if (m && m.lencana !== n) { m.lencana = n; gambar(); } },
      menu: function (baru) { menu = baru; gambar(); }
    };
  }
  w.Sidebar = { pasang: pasang };
})(window);
