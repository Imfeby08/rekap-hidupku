/* ui.js — bantuan tampilan: pengaman teks, ikon, pembaruan layar tanpa kedip, lembar formulir, dan pesan */
function h(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); }
function ik(n, u) { return '<svg class="ik" width="' + (u || 20) + '" height="' + (u || 20) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IKON[n] || '') + '</svg>'; }
function el(q, r) { return (r || document).querySelector(q); }
var rp = RH.rp, pc = RH.persen;

/* Tukar isi layar dengan mengubah bagian yang berbeda saja: isian yang sedang diketik, posisi gulir, dan animasi tetap utuh */
function gambarKe(akar, html) { var t = document.createElement('template'); t.innerHTML = html; samakan(akar, t.content); }
function samakan(a, b) {
  var lama = Array.prototype.slice.call(a.childNodes), peta = {}, pakai = new Set(), ref = a.firstChild;
  lama.forEach(function (n) { var k = n.nodeType === 1 && n.getAttribute('data-k'); if (k) peta[k] = n; });
  Array.prototype.slice.call(b.childNodes).forEach(function (n) {
    var k = n.nodeType === 1 && n.getAttribute('data-k'), m = null;
    if (k) m = peta[k]; else { m = ref; while (m && (pakai.has(m) || (m.nodeType === 1 && m.getAttribute('data-k')))) m = m.nextSibling; }
    if (m && !pakai.has(m) && m.nodeType === n.nodeType && m.nodeName === n.nodeName) { pakai.add(m); if (m === ref) ref = ref.nextSibling; else a.insertBefore(m, ref); samakanSatu(m, n); }
    else { a.insertBefore(n, ref); pakai.add(n); }
  });
  lama.forEach(function (n) { if (!pakai.has(n)) n.remove(); });
}
function samakanSatu(m, n) {
  if (m.nodeType !== 1) { if (m.nodeValue !== n.nodeValue) m.nodeValue = n.nodeValue; return; }
  if (m.hasAttribute('data-tetap') && m.getAttribute('data-tetap') === n.getAttribute('data-tetap')) return;
  var fokus = document.activeElement === m, i, at;
  for (i = m.attributes.length - 1; i >= 0; i--) { at = m.attributes[i].name; if (!n.hasAttribute(at)) m.removeAttribute(at); }
  for (i = 0; i < n.attributes.length; i++) { at = n.attributes[i]; if (m.getAttribute(at.name) !== at.value) m.setAttribute(at.name, at.value); }
  if (m.nodeName === 'INPUT') { if (m.type === 'checkbox' || m.type === 'radio') m.checked = n.hasAttribute('checked'); else if (!fokus && m.type !== 'file') m.value = n.getAttribute('value') || ''; return; }
  if (m.nodeName === 'TEXTAREA') { if (!fokus) m.value = n.textContent; return; }
  samakan(m, n);
  if (m.nodeName === 'SELECT' && !fokus) { var p = n.querySelector('option[selected]'); m.value = p ? p.value : (m.options[0] || {}).value; }
}

/* ---------- Pesan singkat ---------- */
var _tp; function Pesan(t, jenis) { var e = el('#pesan'); e.textContent = t; e.className = 'pesan ' + (jenis || ''); e.hidden = false; try { if (e.showPopover) { if (e.matches(':popover-open')) e.hidePopover(); e.showPopover(); } } catch (x) { } clearTimeout(_tp); _tp = setTimeout(function () { try { if (e.hidePopover) e.hidePopover(); } catch (x) { } e.hidden = true; }, jenis === 'galat' ? 5000 : 2400); }

/* ---------- Isian formulir ---------- */
var F = {
  isi: function (nm, label, v, o) { o = o || {}; return '<label class="isian' + (o.kelas ? ' ' + o.kelas : '') + '"><span>' + h(label) + '</span><input name="' + nm + '" value="' + h(v) + '" type="' + (o.type || 'text') + '"' + (o.uang ? ' data-uang inputmode="numeric" placeholder="Rp0"' : '') + (o.angka ? ' inputmode="decimal"' : '') + (o.ph ? ' placeholder="' + h(o.ph) + '"' : '') + (o.maks ? ' maxlength="' + o.maks + '"' : '') + (o.auto ? ' autofocus' : '') + ' autocomplete="' + (o.ac || 'off') + '">' + (o.bantu ? '<small>' + h(o.bantu) + '</small>' : '') + '<em class="salah" data-salah="' + nm + '"></em></label>'; },
  uang: function (nm, label, v, o) { return F.isi(nm, label, v ? rp(v) : '', Object.assign({ uang: 1 }, o)); },
  tgl: function (nm, label, v, o) { return F.isi(nm, label, v, Object.assign({ type: 'date' }, o)); },
  pilih: function (nm, label, v, daftar, o) { o = o || {}; return '<label class="isian"><span>' + h(label) + '</span><select name="' + nm + '"' + (o.attr || '') + '>' + F.opsi(daftar, v, o.kosong) + '</select>' + (o.bantu ? '<small>' + h(o.bantu) + '</small>' : '') + '<em class="salah" data-salah="' + nm + '"></em></label>'; },
  opsi: function (daftar, v, kosong) { return (kosong !== undefined ? '<option value="">' + h(kosong) + '</option>' : '') + daftar.map(function (d) { var a = Array.isArray(d) ? d : [d, d]; return '<option value="' + h(a[0]) + '"' + (String(a[0]) === String(v) ? ' selected' : '') + '>' + h(a[1]) + '</option>'; }).join(''); },
  cip: function (nm, label, v, daftar, kelas) { return '<fieldset class="cip ' + (kelas || '') + '"><legend>' + h(label) + '</legend><div>' + daftar.map(function (d) { var a = Array.isArray(d) ? d : [d, d]; return '<label><input type="radio" name="' + nm + '" value="' + h(a[0]) + '"' + (String(a[0]) === String(v) ? ' checked' : '') + '><span>' + h(a[1]) + '</span></label>'; }).join('') + '</div><em class="salah" data-salah="' + nm + '"></em></fieldset>'; },
  hari: function (v) { var p = String(v || '').split(','); return '<fieldset class="cip hari"><legend>Hari</legend><div>' + RH.HARI.map(function (n, i) { return '<label><input type="checkbox" name="hari" value="' + (i + 1) + '"' + (p.indexOf(String(i + 1)) >= 0 ? ' checked' : '') + '><span>' + n.slice(0, 3) + '</span></label>'; }).join('') + '</div></fieldset>'; },
  centang: function (nm, label, on, bantu) { return '<label class="saklar"><input type="checkbox" name="' + nm + '" value="YA"' + (on ? ' checked' : '') + '><i></i><span><b>' + h(label) + '</b>' + (bantu ? '<small>' + h(bantu) + '</small>' : '') + '</span></label>'; },
  ambil: function (f) { var o = {}; Array.prototype.forEach.call(f.elements, function (e) { if (!e.name || e.disabled) return; if (e.type === 'radio') { if (e.checked) o[e.name] = e.value; } else if (e.type === 'checkbox') { if (e.name === 'hari') { if (e.checked) o.hari = (o.hari ? o.hari + ',' : '') + e.value; } else o[e.name] = e.checked ? 'YA' : 'TIDAK'; } else if (e.type !== 'file') o[e.name] = e.value; }); return o; },
  salah: function (f, e) { f.querySelectorAll('.salah').forEach(function (x) { x.textContent = ''; }); f.querySelectorAll('[aria-invalid]').forEach(function (x) { x.removeAttribute('aria-invalid'); }); if (!e) return; var t = e.kolom && f.querySelector('[data-salah="' + e.kolom + '"]'); (t || f.querySelector('[data-salah=""]')).textContent = e.message; var i = e.kolom && f.querySelector('[name="' + e.kolom + '"]'); if (i) { i.setAttribute('aria-invalid', 'true'); i.focus(); } }
};
/* ---------- Lembar (dialog; di ponsel muncul dari bawah) ---------- */
var Lembar = {
  o: null,
  buka: function (o) {                                                                           // { judul, isi, tombol, simpan(data, form), hapus(), siap(form), lebar }
    this.o = o; var d = el('#lembar');
    d.className = 'lembar ' + (o.lebar || ''); d.innerHTML = '<form method="dialog" novalidate><header><h2 tabindex="-1"' + (/ autofocus/.test(o.isi) ? '' : ' autofocus') + '>' + h(o.judul) + '</h2><button type="button" class="bulat" data-a="lembar.tutup" aria-label="Tutup">' + ik('tutup') + '</button></header><div class="isi">' + o.isi + '<em class="salah" data-salah="" role="alert"></em></div>' + (o.simpan || o.hapus ? '<footer>' + (o.hapus ? '<button type="button" class="tb ' + (o.teksHapus ? '' : 'bahaya') + '" data-a="lembar.hapus">' + h(o.teksHapus || 'Hapus') + '</button>' : '') + (o.simpan ? '<button type="submit" class="tb utama">' + h(o.tombol || 'Simpan') + '</button>' : '') + '</footer>' : '') + '</form>';
    if (!d.open) d.showModal(); var f = el('form', d); if (o.siap) o.siap(f);
    f.onsubmit = function (e) { e.preventDefault(); Lembar.kirim(f); };
  },
  kirim: function (f) {
    var o = this.o, b = el('button[type=submit]', f), t = b && b.textContent, self = this; F.salah(f); if (!o || !o.simpan) return;
    try { var r = o.simpan(F.ambil(f), f); if (r && r.then) { b.disabled = true; b.innerHTML = ik('putar') + ' Sebentar…'; b.classList.add('muter'); r.then(function (x) { if (x !== false && self.o === o) self.tutup(); }, function (e) { F.salah(f, e); }).then(function () { b.disabled = false; b.textContent = t; b.classList.remove('muter'); }); } else if (r !== false && this.o === o) this.tutup(); }
    catch (e) { if (!e.code) console.error(e); F.salah(f, e); }
  },
  tutup: function () { this.o = null; var d = el('#lembar'); if (d.open) d.close(); d.innerHTML = ''; },
  yakin: function (judul, isi, tombol, fn) { this.buka({ judul: judul, isi: '<p>' + h(isi) + '</p>', tombol: tombol, simpan: fn, lebar: 'kecil' }); var b = el('#lembar button[type=submit]'); b.className = 'tb bahaya penuh'; }
};
document.addEventListener('input', function (e) {                                                // Rp1.500.000 saat mengetik
  var t = e.target; if (!t.hasAttribute || !t.hasAttribute('data-uang')) return; var a = t.value.replace(/\D/g, '').slice(0, 13); var ekor = t.value.length - t.selectionEnd; t.value = a ? rp(+a) : ''; try { var p = Math.max(0, t.value.length - ekor); t.setSelectionRange(p, p); } catch (x) { }
}, true);
