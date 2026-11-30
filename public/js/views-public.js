import { esc, icon, fmt, badge, api, toast, daysUntil, skeleton } from './ui.js';
import { renderMap, legend } from './map.js';

const stat = (c) => (c.tenggatLewat ? 'tenggat' : c.statusVerifikasi);
const barCls = (c) => (c.tenggatLewat ? 'late' : c.statusVerifikasi === 'diperselisihkan' ? 'dispute' : '');
const badges = (c) => badge(c.statusVerifikasi) + (c.tenggatLewat ? ' ' + badge('tenggat') : '');

/* ================= Beranda ================= */
export async function home(ctx) {
  const [cs, nodes] = await Promise.all([ctx.concessions(), api('/api/iot/nodes')]);
  const hs = await ctx.hotspots();
  const ev = await api('/api/evidence');
  const lolos = ev.hasil.filter((e) => e.status === 'lolos').length;
  const sample = nodes.nodes.filter((n) => ['SN-A01', 'SN-B02', 'SN-C02'].includes(n.id));
  const html = `
  <section class="hero"><div class="wrap hero-grid">
    <div>
      <h1>Siapa yang memulihkan lahan setelah api padam?</h1>
      <p class="lede">BARA mencatat apa yang dijanjikan pemegang izin setelah kebakaran dan apa yang terbukti di lapangan. Setiap konsesi punya satu halaman rapor yang terbuka untuk semua orang.</p>
      <div class="cta"><a class="btn primary lg" href="#/rapor/${cs[0].id}">Lihat rapor ${icon('arrow', 's20')}</a><a class="btn lg" href="#/metodologi">Cara kerja</a></div>
    </div>
    <figure class="hero-map" style="margin:0">
      <a href="#/peta" aria-label="Buka peta konsesi" style="display:block;aspect-ratio:10/7;border-radius:6px;overflow:hidden">${renderMap({ concessions: cs, hotspots: hs, sensors: [], layers: { sensor: false }, labels: false, interactive: false })}</a>
      <figcaption class="cap"><span>Tiga konsesi pilot, Kabupaten Pulang Pisau</span><span>Titik panas: ${esc(hs.length ? 'SiPongi, 30 Nov 2026' : '')}</span></figcaption>
    </figure>
  </div>
  <div class="wrap"><dl class="ledger">
    <div><dt>Konsesi dipantau</dt><dd>${cs.length}</dd><small>Sumber: daftar pilot BARA, 30 Nov 2026</small></div>
    <div><dt>Relawan terdaftar</dt><dd>30</dd><small>Sumber: catatan pelatihan kampus mitra</small></div>
    <div><dt>Laporan terverifikasi</dt><dd>${lolos}</dd><small>Lolos dua pemeriksa, dari ${ev.hasil.length} laporan masuk</small></div>
  </dl></div></section>

  <section class="section"><div class="wrap">
    <div class="section-head"><div><h2>Rapor konsesi</h2><p>Urutan mengikuti pembaruan terakhir. Setiap angka memuat sumber dan tanggal di halaman rapornya.</p></div><a class="btn" href="#/peta">${icon('map', 's16')}Buka peta</a></div>
    <div class="report-list">${cs.map((c) => `
      <a class="report-row" href="#/rapor/${c.id}">
        <div><h3>${esc(c.nama)}</h3><p class="meta">${esc(c.jenis)} · ${esc(c.kabupaten)}</p><div class="row" style="margin-top:10px;gap:8px">${badges(c)}</div></div>
        <div class="kv">Luas terbakar<b>${fmt.n(c.terbakarHa)} ha · ${fmt.n(c.persenTerbakar, 1)}%</b>dari ${fmt.n(c.luasHa)} ha</div>
        <div class="kv">Progres pemulihan<b>${c.progres}%</b><div class="bar ${barCls(c)}" role="img" aria-label="Progres pemulihan ${c.progres} persen"><i style="width:${c.progres}%"></i></div></div>
        <span class="go">${icon('arrow', 's20')}</span>
      </a>`).join('')}
    </div></div></section>

  <section class="section" style="padding-top:8px"><div class="wrap">
    <div class="section-head"><div><h2>Dari deteksi sampai rapor</h2><p>Empat langkah, dan tidak ada langkah yang dilewati.</p></div></div>
    <ol class="flow flow-wrap">
      <li><h3>Deteksi</h3><p>Titik panas dan citra satelit ditumpangkan pada batas konsesi. Sistem membuat tugas verifikasi.</p></li>
      <li><h3>Verifikasi</h3><p>Relawan terlatih merekam foto berlokasi, bahkan tanpa sinyal. Sensor lahan melengkapi dengan data muka air.</p></li>
      <li><h3>Rapor</h3><p>Dua pemeriksa independen harus setuju sebelum laporan tampil. Pemegang izin punya 14 hari untuk menyanggah.</p></li>
      <li><h3>Eskalasi</h3><p>Ringkasan kuartal dikirim ke pengawas, dinas, dan DPRD lengkap dengan bukti yang dapat dilacak.</p></li>
    </ol></div></section>

  <section class="section" style="padding-top:8px"><div class="wrap iot-strip">
    <div><h2>Sensor di lahan, bukti di rapor</h2><p>Simpul sensor mengukur muka air tanah, kelembapan, suhu, dan asap, lalu mengirimnya lewat jaringan LoRa. Angkanya membantu relawan memilih lokasi dan menjaga keselamatan, tetapi tidak menggantikan verifikasi dua pemeriksa.</p><a class="btn" href="#/sensor">Lihat sensor langsung ${icon('arrow', 's16')}</a></div>
    <div class="mini-sensors" aria-label="Contoh pembacaan sensor">${sample.map((n) => `<div><div><b>${esc(n.id)}</b> <span class="xs">${esc(n.nama)}</span></div><span class="xs">Muka air</span><b>${fmt.n(Math.abs(n.tmat), 0)} cm</b></div>`).join('')}</div>
  </div></section>`;
  return { title: 'Beranda', html };
}

/* ================= Peta ================= */
export async function peta(ctx) {
  const [cs, hs, nodes, ev] = await Promise.all([ctx.concessions(), ctx.hotspots(), api('/api/iot/nodes'), api('/api/evidence')]);
  const st = { sel: null, layers: { batas: true, bakar: true, panas: true, bukti: true, sensor: true }, filter: 'semua', q: '', view: 'peta' };
  const L = [['batas', 'Batas konsesi'], ['bakar', 'Bekas bakar'], ['panas', 'Titik panas'], ['bukti', 'Titik verifikasi'], ['sensor', 'Sensor lahan']];
  const html = `<div class="map-page">
    <aside class="map-side" aria-label="Daftar konsesi dan penyaring"><div class="pad">
      <h1 style="font-size:24px">Peta konsesi</h1>
      <p class="muted small" style="margin:6px 0 16px">Pilih konsesi di peta atau daftar. Tiap fungsi peta punya padanan tabel.</p>
      <label class="field"><span>Cari konsesi</span><input class="input" id="q" type="search" placeholder="Nama atau jenis izin" autocomplete="off"></label>
      <div class="row" style="margin-top:14px" role="group" aria-label="Penyaring status">${[['semua', 'Semua'], ['terverifikasi', 'Terverifikasi'], ['diperselisihkan', 'Diperselisihkan'], ['belum', 'Belum']].map(([k, l]) => `<button class="chip" data-f="${k}" aria-pressed="${k === 'semua'}">${l}</button>`).join('')}</div>
      <div class="map-list" id="list"></div>
      <div style="margin-top:20px"><div class="seg" role="group" aria-label="Tampilan"><button data-v="peta" aria-pressed="true">Peta</button><button data-v="tabel" aria-pressed="false">Tabel titik</button></div></div>
      <div id="tbl" class="map-table" hidden></div>
    </div></aside>
    <div class="map-stage" id="stage">
      <div class="layer-ctl" role="group" aria-label="Lapisan peta"><b class="small">${icon('layers', 's16')} Lapisan</b>${L.map(([k, l]) => `<label class="check"><input type="checkbox" data-l="${k}" checked>${l}</label>`).join('')}</div>
      <div id="svgbox" style="width:100%;height:100%"></div>${legend()}
      <div class="map-pop" id="pop" hidden></div>
    </div></div>`;
  const mount = (root) => {
    const $ = (s) => root.querySelector(s);
    const draw = () => {
      $('#svgbox').innerHTML = renderMap({ concessions: cs, hotspots: hs, sensors: nodes.nodes, evidence: ev.hasil, layers: st.layers, selected: st.sel });
    };
    const matches = () => cs.filter((c) => (st.filter === 'semua' || c.statusVerifikasi === st.filter) && (!st.q || (c.nama + c.jenis).toLowerCase().includes(st.q)));
    const list = () => {
      const m = matches();
      $('#list').innerHTML = m.length ? m.map((c) => `<button class="map-item" data-id="${c.id}" aria-pressed="${st.sel === c.id}"><b>${esc(c.nama)}</b><div class="meta">${esc(c.jenis)} · ${fmt.n(c.terbakarHa)} ha terbakar</div>${badges(c)}</button>`).join('')
        : `<div class="empty"><b>Tidak ada konsesi yang cocok</b><p>Ubah kata kunci atau pilih status lain.</p></div>`;
    };
    const table = () => {
      const rows = [...hs.map((h) => ({ k: 'Titik panas', id: h.id, d: `${h.aktif ? 'Aktif' : 'Lama'}, ${h.sumber}`, w: h.waktu })), ...nodes.nodes.map((n) => ({ k: 'Sensor', id: n.id, d: `${n.nama}, muka air ${Math.abs(n.tmat)} cm`, w: new Date(n.lastSeen).toISOString() })), ...ev.hasil.filter((e) => e.status === 'lolos').map((e) => ({ k: 'Bukti', id: e.id, d: `${e.jenis}, ${e.lat.toFixed(3)}, ${e.lon.toFixed(3)}`, w: e.waktu }))];
      $('#tbl').innerHTML = `<div class="table-wrap panel"><table class="t"><caption class="sr-only">Titik pada peta</caption><thead><tr><th>Jenis</th><th>Kode</th><th>Keterangan</th></tr></thead><tbody>${rows.map((r) => `<tr><td>${r.k}</td><td>${r.id}</td><td style="white-space:normal;line-height:1.35;padding-block:8px">${esc(r.d)}<br><span class="xs muted">${fmt.dt(r.w)}</span></td></tr>`).join('')}</tbody></table></div>`;
    };
    const showPop = (id, el) => {
      const c = cs.find((x) => x.id === id); const pop = $('#pop');
      st.sel = id; draw(); list();
      pop.hidden = false;
      pop.innerHTML = `<button class="btn ghost sm x" aria-label="Tutup ringkasan" style="min-height:32px;padding:0 8px">${icon('x', 's16')}</button><h4>${esc(c.nama)}</h4><p class="muted xs">${esc(c.jenis)} · ${esc(c.kabupaten)}</p><div style="margin:10px 0">${badges(c)}</div><p class="small">Terbakar <b class="num">${fmt.n(c.terbakarHa)} ha</b> (${fmt.n(c.persenTerbakar, 1)}%). Progres pemulihan <b class="num">${c.progres}%</b>.</p><p class="xs muted" style="margin:8px 0 12px">Sumber: Sentinel-2 dan peninjauan dua pemeriksa. Diperbarui ${fmt.date(c.diperbarui)}.</p><a class="btn primary sm block" href="#/rapor/${c.id}">Buka halaman rapor</a>`;
      pop.querySelector('.x').onclick = () => { pop.hidden = true; st.sel = null; draw(); list(); bindMap(); };
      bindMap();
    };
    const bindMap = () => {
      root.querySelectorAll('.poly').forEach((p) => {
        p.onclick = () => showPop(p.dataset.cid);
        p.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); showPop(p.dataset.cid); } };
      });
    };
    draw(); list(); table(); bindMap();
    $('#q').oninput = (e) => { st.q = e.target.value.trim().toLowerCase(); list(); };
    root.querySelectorAll('[data-f]').forEach((b) => b.onclick = () => { st.filter = b.dataset.f; root.querySelectorAll('[data-f]').forEach((x) => x.setAttribute('aria-pressed', x === b)); list(); });
    root.querySelectorAll('[data-l]').forEach((c) => c.onchange = () => { st.layers[c.dataset.l] = c.checked; draw(); bindMap(); });
    root.querySelectorAll('[data-v]').forEach((b) => b.onclick = () => { root.querySelectorAll('[data-v]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#tbl').hidden = b.dataset.v !== 'tabel'; $('#list').hidden = b.dataset.v === 'tabel'; });
    $('#list').onclick = (e) => { const b = e.target.closest('.map-item'); if (b) showPop(b.dataset.id); };
  };
  return { title: 'Peta konsesi', html, mount, full: true };
}

/* ================= Rapor ================= */
export async function rapor(ctx, { id }) {
  let r;
  try { r = await api(`/api/concessions/${id}/report`); } catch { return notfound(); }
  const cs = await ctx.concessions();
  const c = cs.find((x) => x.id === id);
  const hs = r.titikPanas;
  const days = daysUntil(r.tenggat);
  const tl = [...r.timeline].sort((a, b) => a.tgl.localeCompare(b.tgl));
  const tlIcon = { izin: 'file', api: 'flame', sanksi: 'scale', tenggat: 'clock', pemulihan: 'check', sanggah: 'scale' };
  const awan = r.tutupanAwanPersen;
  const oblStatus = (s) => badge(s);
  const bukti = r.bukti;
  const sens = r.sensor;

  const html = `<div class="wrap">
    <nav class="crumbs" aria-label="Jejak halaman"><a href="#/">Beranda</a> / <a href="#/peta">Konsesi</a> / ${esc(r.nama)}</nav>
    <header class="rapor-head"><div><h1>${esc(r.nama)}</h1><p class="sub"><span>${esc(r.jenis)}</span><span>${esc(r.kabupaten)}</span><span>${esc(r.noSk)}</span><span>Diperbarui ${fmt.date(r.diperbarui)}</span></p><div class="row" style="margin-top:12px;gap:8px">${badges(c)}<span class="badge none">${icon('scale')}${esc(r.sanksi)}</span></div></div>
      <div class="row"><button class="btn" id="share">${icon('share', 's16')}Bagikan</button><a class="btn primary" href="/api/export/${id}.csv" download>${icon('download', 's16')}Unduh CSV</a></div></header>
    <div class="note-bar" role="note">${icon('info', 's20')}<p><b>Rapor ini mencatat pemulihan, bukan penyebab kebakaran.</b> Data adalah simulasi pilot dengan nama dan angka fiktif.</p></div>
    <dl class="facts">
      <div><dt>Luas konsesi</dt><dd>${fmt.n(r.luasHa)} ha</dd><small>Sumber: ${esc(r.noSk)}</small></div>
      <div><dt>Luas terbakar</dt><dd>${fmt.n(r.terbakarHa)} ha</dd><small>Citra Sentinel-2, awan ${awan}%</small></div>
      <div><dt>Persen terbakar</dt><dd>${fmt.n(r.persenTerbakar, 1)}%</dd><small>Terbakar dibagi luas konsesi</small></div>
      <div><dt>Progres pemulihan</dt><dd>${r.progres}%</dd><small>${r.tenggatLewat ? `Tenggat ${fmt.date(r.tenggat)} lewat` : `Tenggat ${fmt.date(r.tenggat)}, ${days} hari lagi`}</small></div>
    </dl>
    ${awan >= 40 ? `<div class="note-bar" style="margin-top:12px;background:var(--amber-50);border-color:#F1DB86">${icon('cloud', 's20')}<p>Citra pada tanggal ini tertutup awan atau asap (${awan}%). Verifikasi lapangan diperlukan.</p></div>` : ''}
    <div class="rapor-grid">
      <div class="stack" style="--gap:24px">
        <section class="panel" aria-labelledby="h-peta"><header><h3 id="h-peta">Peta dan garis waktu</h3><span class="xs muted">Sumber: SiPongi, Sentinel-2</span></header>
          <div style="aspect-ratio:10/6;border-bottom:1px solid var(--line);overflow:hidden">${renderMap({ concessions: [c], hotspots: hs, sensors: [], evidence: bukti, layers: { bukti: true, sensor: false }, labels: false, interactive: false, view: viewBox(c) })}</div>
          <div class="body"><ol class="timeline">${tl.map((t) => `<li><span class="tl-dot ${t.jenis}">${icon(tlIcon[t.jenis] || 'clock', 's16')}</span><div><time>${fmt.date(t.tgl)}</time><b>${esc(t.judul)}</b><span class="src">Sumber: ${esc(t.sumber)}</span></div></li>`).join('')}</ol></div></section>
      </div>
      <div class="stack" style="--gap:24px">
        <section class="panel tight" aria-labelledby="h-obl"><header><h3 id="h-obl">Kewajiban pemulihan</h3></header>
          <ul class="obl">${r.kewajiban.map((k) => `<li><span class="code">${k.kode}</span><div><b>${esc(k.nama)}</b><small>${esc(k.catatan)}</small></div>${oblStatus(k.status)}</li>`).join('')}</ul></section>
        <section class="panel tight" aria-labelledby="h-sen"><header><h3 id="h-sen">Sensor lahan</h3><a class="small" href="#/sensor">Semua sensor</a></header>
          ${sens ? `<div class="sensor-box"><div class="kv">Muka air rata-rata<b>${fmt.n(Math.abs(sens.tmat_rata2_cm), 0)} cm</b>ambang ${sens.ambang_cm} cm</div><div class="kv">Di bawah ambang<b>${sens.di_bawah_ambang} dari ${sens.jumlah}</b>sensor</div><div class="kv">Waspada asap<b>${sens.waspada_asap}</b>sensor</div></div><p class="xs muted" style="padding:12px 20px;border-top:1px solid var(--line)">Data sensor otomatis, bukan hasil verifikasi. Dipakai sebagai petunjuk lokasi dan keselamatan.</p>` : '<div class="empty"><b>Belum ada sensor</b><p>Sensor lahan belum dipasang di konsesi ini.</p></div>'}</section>
        <section class="panel" aria-labelledby="h-met"><header><h3 id="h-met">Metodologi dan batasan</h3></header><div class="body small stack" style="--gap:8px"><p>Luas terbakar dihitung dari citra Sentinel-2. Citra bisa tertutup awan, karena itu tiap angka disertai persen tutupan awan.</p><p>Laporan lapangan baru tampil setelah dua pemeriksa independen setuju. Rapor tidak menyebut siapa penyulut api.</p><a href="#/metodologi">Baca metodologi lengkap</a></div></section>
        <div class="row"><a class="btn" href="/api/export/${id}.geojson" download>${icon('download', 's16')}GeoJSON</a><a class="btn" href="#/data">Aturan data</a></div>
      </div>
    </div>
    <div class="stack" style="--gap:24px;margin-top:24px">
        <section class="panel tight" aria-labelledby="h-bukti"><header><h3 id="h-bukti">Bukti terverifikasi</h3><span class="xs muted">${bukti.filter((b) => b.status === 'lolos').length} lolos dari ${bukti.length} laporan</span></header>
          ${buktiTable(bukti)}</section>
        <section class="panel" aria-labelledby="h-sg"><header><h3 id="h-sg">Sanggahan</h3>${r.sanggahan ? badge('diperselisihkan') : ''}</header>
          ${r.sanggahan ? `<div class="rebut"><div><h4>Temuan <span class="xs muted">${fmt.date(r.sanggahan.temuan.tanggal)}</span></h4><p class="small">${esc(r.sanggahan.temuan.isi)}</p><p class="when">Bukti: ${esc(r.sanggahan.temuan.bukti)}</p></div><div><h4>Sanggahan pemegang izin <span class="xs muted">${fmt.date(r.sanggahan.balasan.tanggal)}</span></h4><p class="small">${esc(r.sanggahan.balasan.isi)}</p><p class="when">Bukti: ${esc(r.sanggahan.balasan.bukti)}</p></div></div><div class="body" style="border-top:1px solid var(--line)"><p class="small muted">Status: ${esc(r.sanggahan.status)}. Batas 14 hari: ${fmt.date(r.sanggahan.batas)}. Bila belum ada putusan, kedua pihak tetap tampil berdampingan dan rapor berlabel belum terselesaikan.</p></div>`
          : `<div class="empty">${icon('scale')}<b>Belum ada sanggahan</b><p>Pemegang izin punya 14 hari sejak temuan terbit untuk menyanggah. Sanggahan akan tampil di sini, berdampingan dengan temuan.</p></div>`}</section>
    </div></div>`;
  const mount = (root) => {
    root.querySelector('#share').onclick = async () => {
      const url = location.href;
      try { if (navigator.share) await navigator.share({ title: `Rapor ${r.nama}`, url }); else { await navigator.clipboard.writeText(url); toast('Tautan rapor disalin.'); } } catch { /* dibatalkan */ }
    };
    sortable(root);
  };
  return { title: `Rapor ${r.nama}`, html, mount };
}

function viewBox(c) {
  const pts = c.poligon.split(' ').map((p) => p.split(',').map(Number));
  const xs = pts.map((p) => p[0]); const ys = pts.map((p) => p[1]);
  const x0 = Math.min(...xs) - 50, x1 = Math.max(...xs) + 50, y0 = Math.min(...ys) - 40, y1 = Math.max(...ys) + 40;
  const w = Math.max(x1 - x0, (y1 - y0) / 0.6), h = w * 0.6;
  const cy = (y0 + y1) / 2, cx = (x0 + x1) / 2;
  return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
}

function buktiTable(rows) {
  if (!rows.length) return `<div class="empty">${icon('camera')}<b>Belum ada bukti terverifikasi</b><p>Data akan muncul setelah dua pemeriksa menyetujui laporan pertama.</p></div>`;
  return `<div class="table-wrap"><table class="t" data-sortable><caption class="sr-only">Tabel bukti lapangan</caption><thead><tr><th scope="col">Foto</th><th scope="col"><button data-k="waktu">Waktu ${icon('sort', 's16')}</button></th><th scope="col">Jenis</th><th scope="col">Koordinat</th><th scope="col"><button data-k="relawan">Pelapor ${icon('sort', 's16')}</button></th><th scope="col"><button data-k="status">Status ${icon('sort', 's16')}</button></th></tr></thead><tbody>${rows.map((b) => `<tr data-waktu="${b.waktu}" data-relawan="${b.relawan}" data-status="${b.status}"><td><span class="thumb" role="img" aria-label="Foto bukti ${esc(b.id)}">${icon('camera', 's16')}</span></td><td class="num">${fmt.dt(b.waktu)}</td><td>${esc(b.jenis)}</td><td class="num">${fmt.coord(b.lat, b.lon)}</td><td>${esc(b.relawan)}</td><td>${badge(b.status)}</td></tr>`).join('')}</tbody></table></div>`;
}

function sortable(root) {
  root.querySelectorAll('table[data-sortable]').forEach((t) => {
    t.querySelectorAll('th button').forEach((b) => b.onclick = () => {
      const k = b.dataset.k; const body = t.tBodies[0]; const asc = b.dataset.asc !== '1'; b.dataset.asc = asc ? '1' : '0';
      [...body.rows].sort((x, y) => (x.dataset[k] > y.dataset[k] ? 1 : -1) * (asc ? 1 : -1)).forEach((r) => body.append(r));
    });
  });
}

/* ================= Sensor (IoT) ================= */
export async function sensor(ctx) {
  const data = await api('/api/iot/nodes');
  const cs = await ctx.concessions();
  const cname = (id) => (cs.find((c) => c.id === id)?.nama || id).replace('PT ', '');
  const html = `<div class="wrap">
    <div class="app-top"><div><h1>Sensor lahan</h1><p class="muted" style="margin-top:6px;max-width:62ch">Simpul sensor memantau muka air tanah, suhu, dan asap di dalam konsesi. Pembacaan masuk langsung lewat gateway. Data ini petunjuk, bukan bukti terverifikasi.</p></div>
      <span class="badge none" id="conn"><span class="live-dot off" id="dot"></span><span id="connt">Menyambung</span></span></div>
    <div class="iot-grid">
      <section class="panel tight" aria-labelledby="h-nodes"><header><h3 id="h-nodes">Simpul sensor</h3><span class="xs muted">Ambang muka air ${data.ambang.tmat_cm} cm (PP 57/2016)</span></header>
        <div class="table-wrap"><table class="t node-table" id="nodes"><caption class="sr-only">Pembacaan sensor terbaru</caption><thead><tr><th scope="col">Sensor</th><th scope="col">Konsesi</th><th scope="col">Muka air</th><th scope="col">Tren 24 jam</th><th scope="col">Suhu</th><th scope="col">PM2,5</th><th scope="col">Status</th><th scope="col">Sinyal</th></tr></thead><tbody></tbody></table></div></section>
      <div class="stack" style="--gap:24px">
        <section class="panel tight" aria-labelledby="h-pipe"><header><h3 id="h-pipe">Jalur data</h3></header>
          <div class="pipe">
            <div><span class="ic">${icon('droplets', 's20')}</span><div><b>Simpul sensor</b><small>Muka air, kelembapan tanah, suhu, PM2,5. Tenaga surya, kirim tiap 10 menit.</small></div></div>
            <div><span class="ic">${icon('gateway', 's20')}</span><div><b>Gateway LoRaWAN</b><small>Satu per konsesi, menyimpan data bila internet putus.</small></div></div>
            <div><span class="ic">${icon('radio', 's20')}</span><div><b>MQTT lalu HTTPS</b><small>Jembatan meneruskan ke <code>POST /api/iot/readings</code> dengan kunci perangkat.</small></div></div>
            <div><span class="ic">${icon('database', 's20')}</span><div><b>Basis data BARA</b><small>Menautkan sensor ke konsesi, memicu mode keselamatan relawan.</small></div></div>
          </div></section>
        <section class="panel" aria-labelledby="h-api"><header><h3 id="h-api">Kontrak pengiriman</h3></header><div class="body" style="padding:0"><pre class="code" style="border-radius:0 0 8px 8px">POST /api/iot/readings
x-api-key: &lt;kunci perangkat&gt;

{ "device_id": "SN-A01",
  "ts": "2026-11-30T08:10:00+07:00",
  "metrics": { "tmat": -31.5, "lembap": 76,
               "suhu": 29.9, "pm25": 21,
               "baterai": 82, "rssi": -104 } }</pre></div></section>
      </div></div></div>`;
  const mount = (root, signal) => {
    const rows = new Map(data.nodes.map((n) => [n.id, n]));
    const tbody = root.querySelector('#nodes tbody');
    const spark = (arr) => { const mn = Math.min(...arr), mx = Math.max(...arr), rg = mx - mn || 1; return `<svg class="spark" viewBox="0 0 84 24" aria-hidden="true"><polyline points="${arr.map((v, i) => `${(i / (arr.length - 1)) * 84},${22 - ((v - mn) / rg) * 20}`).join(' ')}"/></svg>`; };
    const stBadge = (n) => n.flags.includes('asap') ? badge('asap') : n.flags.includes('kering') ? badge('kering') : badge('normal');
    const draw = (flashId) => {
      tbody.innerHTML = [...rows.values()].map((n) => `<tr id="r-${n.id}" class="${n.id === flashId ? 'flash' : ''}"><td><b>${esc(n.id)}</b><br><span class="xs muted">${esc(n.nama)}</span></td><td>${esc(cname(n.konsesi))}</td><td class="num"><b>${fmt.n(Math.abs(n.tmat), 1)} cm</b></td><td>${spark(n.spark)}</td><td class="num">${fmt.n(n.suhu, 1)} °C</td><td class="num">${fmt.n(n.pm25)} µg/m³</td><td>${stBadge(n)}</td><td class="num xs">${n.rssi} dBm<br>${icon('battery', 's16')} ${n.baterai}%</td></tr>`).join('');
    };
    draw();
    const dot = root.querySelector('#dot'), t = root.querySelector('#connt');
    const es = new EventSource('/api/iot/stream');
    es.onopen = () => { dot.classList.remove('off'); t.textContent = 'Langsung, tiap 6 detik'; };
    es.onerror = () => { dot.classList.add('off'); t.textContent = 'Terputus, mencoba lagi'; };
    es.onmessage = (e) => { const m = JSON.parse(e.data); if (m.type === 'reading') { const o = rows.get(m.node.id); m.node.spark = [...o.spark.slice(1), m.node.tmat]; rows.set(m.node.id, m.node); draw(m.node.id); } };
    signal.addEventListener('abort', () => es.close());
  };
  return { title: 'Sensor lahan', html, mount };
}

/* ================= Metodologi ================= */
export function metodologi() {
  const html = `<div class="wrap doc">
    <nav class="toc" aria-label="Isi halaman"><a href="#/metodologi" data-s="tujuan">Tujuan dan batas</a><a href="#/metodologi" data-s="angka">Dari mana angka berasal</a><a href="#/metodologi" data-s="verif">Verifikasi dua pemeriksa</a><a href="#/metodologi" data-s="sanggah">Hak sanggah</a><a href="#/metodologi" data-s="sensor">Sensor lahan</a><a href="#/metodologi" data-s="privasi">Privasi dan keselamatan</a></nav>
    <article class="prose" style="max-width:72ch">
      <h1 style="margin-bottom:12px">Metodologi dan batasan data</h1>
      <p class="muted" style="margin-bottom:32px">Versi 2.0 untuk pilot, 30 November 2026. Perubahan aturan dicatat dan diumumkan di halaman ini.</p>
      <section id="tujuan"><h2>Tujuan dan batas</h2><p>BARA menautkan izin, kebakaran, sanksi, dan progres pemulihan dalam satu halaman rapor per konsesi.</p><div class="callout"><b>Yang tidak dilakukan BARA</b>Menentukan siapa penyulut api, menggantikan penegakan hukum, atau memprediksi kebakaran. Rapor ini mencatat pemulihan, bukan penyebab kebakaran.</div></section>
      <section id="angka"><h2>Dari mana angka berasal</h2><ul><li><b>Titik panas</b>: SiPongi dan NASA FIRMS, diperbarui sekurang-kurangnya harian.</li><li><b>Luas bekas bakar</b>: citra Sentinel-2. Tiap angka memuat tanggal citra dan persen tutupan awan.</li><li><b>Batas konsesi</b>: diperoleh lewat permohonan informasi publik. Bila tidak tersedia, dipakai peta resmi pengganti dan ditandai.</li><li><b>Bukti lapangan</b>: foto berlokasi dengan cap waktu dan hash SHA-256 yang dihitung di server.</li></ul></section>
      <section id="verif"><h2>Verifikasi dua pemeriksa</h2><p>Laporan relawan baru tampil di rapor setelah dua pemeriksa berbeda orang menyetujuinya. Pemeriksa kedua tidak melihat keputusan pemeriksa pertama. Bila keputusan berbeda, laporan diteruskan ke koordinator.</p>
        <table class="status-table"><thead><tr><th>Status</th><th>Arti</th></tr></thead><tbody>
          <tr><td>${badge('terverifikasi')}</td><td>Bukti lolos dua pemeriksa.</td></tr>
          <tr><td>${badge('belum')}</td><td>Laporan masuk, belum dua keputusan.</td></tr>
          <tr><td>${badge('diperselisihkan')}</td><td>Ada sanggahan yang belum selesai. Temuan dan sanggahan tampil berdampingan.</td></tr>
          <tr><td>${badge('tenggat')}</td><td>Tenggat pemulihan terlewat. Hanya mencatat tanggal, bukan menilai pihak mana pun.</td></tr></tbody></table></section>
      <section id="sanggah"><h2>Hak sanggah</h2><p>Pemegang izin menerima pemberitahuan temuan dan punya 14 hari untuk menyanggah dengan bukti. Koordinator memeriksa, lalu sanggahan tampil di sebelah temuan. Bila belum ada putusan pada hari ke-14, rapor diperbarui dengan label belum terselesaikan.</p></section>
      <section id="sensor"><h2>Sensor lahan</h2><p>Simpul sensor mengukur muka air tanah, kelembapan tanah, suhu, dan PM2,5. Acuan ambang muka air adalah 40 cm di bawah permukaan gambut (PP 57/2016). Data sensor otomatis membantu memilih lokasi dan menjaga keselamatan relawan, tetapi <b>bukan bukti terverifikasi</b>. Kenaikan muka air yang konsisten dapat menjadi petunjuk pembasahan kembali, yang tetap harus diperiksa lapangan.</p></section>
      <section id="privasi"><h2>Privasi dan keselamatan</h2><ul><li>Relawan tampil dengan kode. Kontak tidak pernah tampil publik.</li><li>Wajah pada foto dikaburkan otomatis. Metadata lokasi di luar titik tugas dihapus.</li><li>Tugas dikunci bila titik panas atau sensor asap menunjukkan area masih terbakar.</li></ul></section>
    </article></div>`;
  const mount = (root) => {
    root.querySelectorAll('.toc a').forEach((a) => a.onclick = (e) => { e.preventDefault(); root.querySelector('#' + a.dataset.s)?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); });
  };
  return { title: 'Metodologi', html, mount };
}

/* ================= Data ================= */
export async function data(ctx) {
  const cs = await ctx.concessions();
  const html = `<div class="wrap" style="padding-bottom:24px">
    <div class="app-top"><div><h1>Unduh data</h1><p class="muted" style="margin-top:6px;max-width:62ch">Seluruh data rapor terbuka. Setiap berkas memuat versi data dan tanggal pembaruan. Pakai dengan menyebut BARA sebagai sumber.</p></div></div>
    <div class="panel">${cs.map((c) => `<div class="dl-row"><div><b>${esc(c.nama)}</b><div class="xs muted">Bukti lapangan dan batas, versi 2026.11.30-pilot</div></div><a class="btn sm" href="/api/export/${c.id}.csv" download>${icon('download', 's16')}CSV</a><a class="btn sm" href="/api/export/${c.id}.geojson" download>${icon('download', 's16')}GeoJSON</a></div>`).join('')}</div>
    <div class="section-head" style="margin-top:48px"><div><h2>Antarmuka pemrograman</h2><p>Semua respons menyertakan <code>sumber</code> dan <code>diperbarui_pada</code>.</p></div></div>
    <div class="panel tight table-wrap"><table class="t"><thead><tr><th>Jalur</th><th>Fungsi</th><th>Akses</th></tr></thead><tbody>${[['GET /api/concessions?q=', 'Cari konsesi', 'Publik'], ['GET /api/concessions/{id}/report', 'Rapor lengkap dengan versi dan sumber', 'Publik'], ['GET /api/concessions/{id}/events', 'Kejadian dan bekas bakar', 'Publik'], ['GET /api/iot/nodes', 'Pembacaan sensor terbaru', 'Publik'], ['POST /api/iot/readings', 'Kirim pembacaan sensor (gateway)', 'Perangkat, kunci API'], ['POST /api/evidence', 'Kirim laporan lapangan', 'Relawan'], ['POST /api/evidence/{id}/reviews', 'Kirim keputusan peninjauan', 'Pemeriksa'], ['POST /api/events/{id}/rebuttals', 'Ajukan sanggahan', 'Pemegang izin']].map((r) => `<tr><td><code>${r[0]}</code></td><td>${r[1]}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table></div></div>`;
  return { title: 'Unduh data', html };
}

export function notfound() {
  return { title: 'Halaman tidak ditemukan', html: `<div class="wrap notfound">${icon('map', 's24')}<h1>Halaman ini tidak ada</h1><p class="muted">Alamatnya mungkin salah ketik, atau rapor sudah dipindahkan. Cari lewat peta atau kembali ke beranda.</p><div class="row"><a class="btn primary" href="#/peta">Buka peta</a><a class="btn" href="#/">Ke beranda</a></div></div>` };
}
