/* ekspor.js — membuat berkas Excel (.xlsx) dan PDF langsung di perangkat, tanpa pustaka luar */
var Ekspor = (function () {
  var enc = new TextEncoder(), CRC = (function () { var t = [], c, n, k; for (n = 0; n < 256; n++) { c = n; for (k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc(b) { var c = 0xFFFFFFFF; for (var i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  function le(n, p) { var a = []; for (var i = 0; i < p; i++) a.push((n >>> (8 * i)) & 255); return a; }
  function zip(berkas) {
    var bagian = [], pusat = [], pos = 0;
    berkas.forEach(function (f) { var nm = enc.encode(f[0]), d = enc.encode(f[1]), c = crc(d), h = [].concat(le(20, 2), le(0x800, 2), le(0, 2), le(0, 2), le(0x5C21, 2), le(c, 4), le(d.length, 4), le(d.length, 4), le(nm.length, 2), le(0, 2)); bagian.push(new Uint8Array([0x50, 0x4B, 3, 4].concat(h)), nm, d); pusat.push(new Uint8Array([0x50, 0x4B, 1, 2, 20, 0].concat(h, le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(pos, 4))), nm); pos += 30 + nm.length + d.length; });
    var uk = pusat.reduce(function (a, x) { return a + x.length; }, 0);
    return new Blob(bagian.concat(pusat, [new Uint8Array([0x50, 0x4B, 5, 6, 0, 0, 0, 0].concat(le(berkas.length, 2), le(berkas.length, 2), le(uk, 4), le(pos, 4), [0, 0]))]), { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function x(s) { return String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function kolom(n) { var s = ''; n++; while (n) { s = String.fromCharCode(65 + (n - 1) % 26) + s; n = Math.floor((n - 1) / 26); } return s; }
  /* lembar: [{ nama, kepala:[..], baris:[[..]], lebar:[..] }] — angka tetap angka, bisa dijumlah di Excel */
  function xlsx(lembar) {
    var H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', NS = 'http://schemas.openxmlformats.org/', f = [
      ['[Content_Types].xml', H + '<Types xmlns="' + NS + 'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>' + lembar.map(function (l, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'; }).join('') + '</Types>'],
      ['_rels/.rels', H + '<Relationships xmlns="' + NS + 'package/2006/relationships"><Relationship Id="rId1" Type="' + NS + 'officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'],
      ['xl/workbook.xml', H + '<workbook xmlns="' + NS + 'spreadsheetml/2006/main" xmlns:r="' + NS + 'officeDocument/2006/relationships"><sheets>' + lembar.map(function (l, i) { return '<sheet name="' + x(l.nama.replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets></workbook>'],
      ['xl/_rels/workbook.xml.rels', H + '<Relationships xmlns="' + NS + 'package/2006/relationships">' + lembar.map(function (l, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/worksheet" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (lembar.length + 1) + '" Type="' + NS + 'officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>'],
      ['xl/styles.xml', H + '<styleSheet xmlns="' + NS + 'spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF1EAFF"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf xfId="0" fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf xfId="0" numFmtId="3" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>']];
    lembar.forEach(function (l, i) {
      var sel = function (v, r, c, s) { var a = kolom(c) + r; return typeof v === 'number' && isFinite(v) ? '<c r="' + a + '" s="' + (Math.round(v) === v ? 2 : 0) + '"><v>' + v + '</v></c>' : '<c r="' + a + '" t="inlineStr"' + (s ? ' s="1"' : '') + '><is><t xml:space="preserve">' + x(v) + '</t></is></c>'; };
      f.push(['xl/worksheets/sheet' + (i + 1) + '.xml', H + '<worksheet xmlns="' + NS + 'spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>' + l.kepala.map(function (h, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + ((l.lebar && l.lebar[c]) || 18) + '" customWidth="1"/>'; }).join('') + '</cols><sheetData><row r="1">' + l.kepala.map(function (h, c) { return sel(h, 1, c, 1); }).join('') + '</row>' + l.baris.map(function (b, r) { return '<row r="' + (r + 2) + '">' + b.map(function (v, c) { return sel(v, r + 2, c); }).join('') + '</row>'; }).join('') + '</sheetData></worksheet>']);
    });
    return zip(f);
  }
  /* PDF A4 dengan huruf Helvetica bawaan */
  var W = [278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, 556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, 1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, 667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, 333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, 556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584];
  function lebar(s, u) { var n = 0; for (var i = 0; i < s.length; i++) n += W[s.charCodeAt(i) - 32] || 556; return n * u / 1000; }
  function bersih(s) { return String(s == null ? '' : s).normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[–—]/g, '-').replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').replace(/[^\x20-\x7e]/g, ''); }
  function pdf(o) {                                                                              // { judul, sub, ringkas:[[label,nilai]], kolom:[{n,l,kanan}], baris:[[..]] }
    var hal = [], isi, y, LX = 40, LEBAR = 515;
    function t(s, px, py, u, tebal, warna, kanan, maks) { s = bersih(s); if (maks) while (s.length > 1 && lebar(s, u) * (tebal ? 1.06 : 1) > maks) s = s.slice(0, -2) + '.'; if (kanan) px -= lebar(s, u) * (tebal ? 1.06 : 1); isi.push('BT /' + (tebal ? 'F2' : 'F1') + ' ' + u + ' Tf ' + (warna || '0.17 0.11 0.24') + ' rg ' + px.toFixed(1) + ' ' + py.toFixed(1) + ' Td (' + s.replace(/[\\()]/g, '\\$&') + ') Tj ET'); }
    function kotak(px, py, w, h, c) { isi.push(c + ' rg ' + px.toFixed(1) + ' ' + py.toFixed(1) + ' ' + w.toFixed(1) + ' ' + h.toFixed(1) + ' re f'); }
    function kepala() { kotak(LX, y - 6, LEBAR, 20, '0.945 0.918 1'); var px = LX; o.kolom.forEach(function (k) { t(k.n, k.kanan ? px + k.l - 6 : px + 6, y, 9, true, null, k.kanan); px += k.l; }); y -= 22; }
    function baru() { isi = []; hal.push(isi); y = 800; }
    baru(); t(o.judul, LX, 792, 18, true, '0.44 0.25 0.85'); t(o.sub, LX, 775, 10, false, '0.42 0.36 0.49'); y = 748;
    (o.ringkas || []).forEach(function (r, i) { var px = LX + (i % 3) * 174; t(r[0], px, y, 9, false, '0.42 0.36 0.49'); t(r[1], px, y - 15, 13, true); if (i % 3 === 2 || i === o.ringkas.length - 1) y -= 38; });
    y -= 4; kepala();
    o.baris.forEach(function (b) { if (y < 56) { baru(); kepala(); } var px = LX; o.kolom.forEach(function (k, c) { t(b[c], k.kanan ? px + k.l - 6 : px + 6, y, 9, false, null, k.kanan, k.l - 12); px += k.l; }); isi.push('0.95 0.9 0.93 RG 0.5 w ' + LX + ' ' + (y - 6) + ' m ' + (LX + LEBAR) + ' ' + (y - 6) + ' l S'); y -= 18; });
    if (!o.baris.length) t('Tidak ada data.', LX + 6, y, 10);
    hal.forEach(function (h, i) { isi = h; t('Halaman ' + (i + 1) + ' dari ' + hal.length, LX + LEBAR, 28, 8, false, '0.42 0.36 0.49', true); });
    var ob = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Count ' + hal.length + ' /Kids [' + hal.map(function (h, i) { return (5 + i * 2) + ' 0 R'; }).join(' ') + '] >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    hal.forEach(function (h, i) { var s = h.join('\n'); ob.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (6 + i * 2) + ' 0 R >>', '<< /Length ' + s.length + ' >>\nstream\n' + s + '\nendstream'); });
    var out = '%PDF-1.4\n', pos = []; ob.forEach(function (s, i) { pos.push(out.length); out += (i + 1) + ' 0 obj\n' + s + '\nendobj\n'; }); var xr = out.length;
    out += 'xref\n0 ' + (ob.length + 1) + '\n0000000000 65535 f \n' + pos.map(function (p) { return ('0000000000' + p).slice(-10) + ' 00000 n \n'; }).join('') + 'trailer\n<< /Size ' + (ob.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xr + '\n%%EOF';
    return new Blob([out], { type: 'application/pdf' });
  }
  function unduh(blob, nama) { var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 20000); }
  return { xlsx: xlsx, pdf: pdf, unduh: unduh };
})();
