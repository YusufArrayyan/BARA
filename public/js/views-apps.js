import { esc, icon, fmt, badge, api, toast, store, daysUntil } from './ui.js';
import { renderMap } from './map.js';

/* ================= Aplikasi relawan (PWA, luring dulu) ================= */
export async function relawan(ctx) {
  const [cs, tasksR, nodesR, hs] = await Promise.all([ctx.concessions(), api('/api/tasks'), api('/api/iot/nodes'), ctx.hotspots()]);
  const cname = (id) => cs.find((c) => c.id === id)?.nama.replace('PT ', '') || id;
  const S = { ...{ onboarded: false, offline: false, queue: [] }, ...store.get('relawan', {}), tab: 'tugas', task: null, form: null };
  const save = () => store.set('relawan', { onboarded: S.onboarded, offline: S.offline, queue: S.queue });

  // Mode keselamatan: titik panas aktif ATAU sensor asap di konsesi yang sama mengunci tugas.
  const lockReason = (t) => {
    const asapNode = nodesR.nodes.find((n) => n.konsesi === t.konsesi && n.flags.includes('asap'));
    const hot = hs.find((h) => h.konsesi === t.konsesi && h.aktif);
    if (t.terkunci || asapNode || hot) return asapNode ? `Sensor ${asapNode.id} mencatat PM2,5 ${asapNode.pm25} µg/m³ dan suhu ${fmt.n(asapNode.suhu, 1)} °C.` : 'Titik panas aktif terdeteksi dekat lokasi.';
    return null;
  };
  const tasks = tasksR.hasil.map((t) => ({ ...t, kunci: lockReason(t) }));
  const pending = () => S.queue.filter((q) => q.status === 'lokal').length;

  const html = `<div class="wrap"><div class="stage">
    <div class="side"><h2>Aplikasi relawan</h2><p>Dirancang untuk satu tangan di bawah terik, dan tetap berjalan tanpa sinyal hingga 72 jam penyimpanan.</p><p>Coba sendiri di ponsel di sebelah: pilih tugas, rekam bukti, lalu nyalakan <b>Mode luring</b> untuk melihat antrean bekerja.</p><p class="xs">Tugas di konsesi dengan sensor asap aktif dikunci otomatis. Ini jalur terhubung antara sensor IoT dan keselamatan relawan.</p></div>
    <div class="phone" id="phone" aria-label="Simulasi aplikasi relawan"></div>
    <div class="side"><h2 style="font-size:20px">Yang terjadi di balik layar</h2><ol class="small" style="padding-left:18px;display:grid;gap:8px;margin:0"><li>Foto dan koordinat disimpan di perangkat.</li><li>Saat tersambung, antrean terkirim otomatis.</li><li>Server menghitung hash SHA-256 dan mencatat waktu server.</li><li>Dua pemeriksa meninjau sebelum laporan tampil di rapor.</li></ol></div>
  </div></div>`;

  const mount = (root, signal) => {
    const phone = root.querySelector('#phone');
    const draw = () => {
      let body = '', title = 'Tugas', back = '';
      if (!S.onboarded) { title = 'Selamat bergabung'; body = onboarding(); }
      else if (S.task) { const t = tasks.find((x) => x.id === S.task); title = 'Rekam bukti'; back = 'task'; body = form(t); }
      else if (S.tab === 'tugas') body = list();
      else if (S.tab === 'peta') { title = 'Peta tugas'; body = mapTab(); }
      else { title = 'Antrean kirim'; body = queue(); }
      const nav = S.onboarded && !S.task ? `<nav class="tabbar" aria-label="Menu utama">${[['tugas', 'Tugas', 'list'], ['peta', 'Peta', 'map'], ['antrean', 'Antrean', 'upload']].map(([k, l, i]) => `<button data-tab="${k}" ${S.tab === k ? 'aria-current="page"' : ''}>${icon(i, 's24')}${l}${k === 'antrean' && pending() ? `<span class="count" aria-label="${pending()} menunggu kirim">${pending()}</span>` : ''}</button>`).join('')}</nav>` : '';
      phone.innerHTML = `<div class="status" aria-hidden="true"><span>08:12</span><span>${S.offline ? 'Tanpa sinyal' : '4G'}</span></div>
        <header class="vol-head">${back ? `<button class="btn ghost sm" data-back aria-label="Kembali"><svg class="icon s16" viewBox="0 0 24 24" aria-hidden="true" style="transform:scaleX(-1)"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>Kembali</button>` : `<h1>${title}</h1>`}<button class="net" data-net aria-pressed="${S.offline}" aria-label="Mode luring">${icon(S.offline ? 'cloud-off' : 'cloud', 's16')}${S.offline ? 'Luring' : 'Daring'}</button></header>
        <div class="vol-body" id="vb">${body}</div>${nav}`;
      bind();
    };

    const onboarding = () => `<div class="trainer"><h2 style="font-size:20px">Sebelum tugas pertama</h2><p class="small muted">Pelatihan singkat, sekitar 5 menit. Baca sebelum mulai bertugas.</p>
      <ul class="small" style="margin:0;padding-left:18px;display:grid;gap:8px"><li>Foto hanya lahan. Jangan memotret orang.</li><li>Jangan masuk ke area yang masih berasap atau terbakar.</li><li>Anda tampil dengan kode relawan, bukan nama.</li><li>Anda boleh berhenti kapan saja.</li></ul>
      <label class="check"><input type="checkbox" id="consent"><span>Saya sudah membaca pedoman dan setuju ikut sebagai relawan.</span></label>
      <button class="btn primary lg block" id="start" disabled>Mulai bertugas</button></div>`;
    const list = () => `<p class="small muted">Relawan R-014 · ${tasks.filter((t) => !t.kunci).length} tugas tersedia</p>${tasks.map((t) => `<button class="task ${t.kunci ? 'locked' : ''}" data-task="${t.id}" ${t.kunci ? 'aria-disabled="true"' : ''}><h3>${esc(t.judul)}</h3><div class="meta"><span>${esc(cname(t.konsesi))}</span><span>${icon('pin', 's16')} ${fmt.n(t.jarakKm, 1)} km</span>${t.kunci ? badge('asap', 'Dikunci') : `<span class="badge ${t.prioritas === 'tinggi' ? 'warn' : 'none'}">Prioritas ${t.prioritas}</span>`}</div>${t.kunci ? `<div class="safety">${icon('lock', 's20')}<div><b>Area ini masih terbakar.</b>Tugas dikunci demi keselamatan. ${esc(t.kunci)}</div></div>` : ''}</button>`).join('')}`;
    const form = (t) => {
      const f = S.form || (S.form = { jenis: [t.jenis[0]], foto: 0, safe: false, note: '' });
      return `<div class="stack" style="--gap:16px"><div><h2 style="font-size:18px">${esc(t.judul)}</h2><p class="xs muted">${esc(cname(t.konsesi))} · ${t.id}</p></div>
        <div class="mini-map" style="aspect-ratio:10/5">${renderMap({ concessions: cs.filter((c) => c.id === t.konsesi), hotspots: hs, sensors: [], layers: { sensor: false }, labels: false, interactive: false, view: `${t.x - 260} ${t.y - 130} 520 260` })}</div>
        <p class="small"><b>Koordinat otomatis</b> <span class="num">${fmt.coord(...Object.values(coords(t)))}</span></p>
        <fieldset style="border:0;padding:0;margin:0"><legend class="small" style="font-weight:600;margin-bottom:8px">Jenis bukti</legend><div class="chips">${['Muka air', 'Tutupan', 'Tanda bakar'].map((j) => `<button type="button" class="chip" data-j="${j}" aria-pressed="${f.jenis.includes(j)}">${j}</button>`).join('')}</div></fieldset>
        <div><p class="small" style="font-weight:600;margin-bottom:8px">Foto (maksimal 3)</p><div class="photo-row">${[0, 1, 2].map((i) => `<button type="button" class="photo-slot ${i < f.foto ? 'on' : ''}" data-p="${i}" aria-label="Foto ${i + 1}${i < f.foto ? ', sudah diambil' : ''}">${icon(i < f.foto ? 'check' : 'camera', 's24')}${i < f.foto ? 'Tersimpan' : 'Ambil'}</button>`).join('')}</div></div>
        <label class="field"><span>Catatan singkat</span><textarea class="input" id="note" rows="2" placeholder="Contoh: tanah kering, tutupan rumput rendah">${esc(f.note)}</textarea></label>
        <label class="check"><input type="checkbox" id="safe" ${f.safe ? 'checked' : ''}><span>Area saat ini tidak sedang terbakar dan aman saya masuki.</span></label>
        <button class="btn primary block" style="min-height:56px;font-size:16px" id="save" ${f.safe && f.foto ? '' : 'disabled'}>Simpan bukti</button>
        ${!f.safe ? '<p class="hint" style="margin-top:-6px">Centang pernyataan keselamatan dan ambil minimal satu foto untuk menyimpan.</p>' : ''}</div>`;
    };
    const coords = (t) => { const x = t.x, y = t.y; return { lat: -2.52 + (-0.46) * (y / 700), lon: 113.78 + 0.68 * (x / 1000) }; };
    const mapTab = () => `<div class="mini-map" style="aspect-ratio:10/12">${renderMap({ concessions: cs, hotspots: hs, sensors: nodesR.nodes, layers: {}, labels: false, interactive: false })}</div><ul class="small" style="padding-left:18px;margin:0;display:grid;gap:6px">${tasks.map((t) => `<li><b>${t.id}</b> ${esc(t.judul)}${t.kunci ? ' (dikunci)' : ''}</li>`).join('')}</ul>`;
    const queue = () => S.queue.length ? `${S.offline ? `<div class="safety" style="background:var(--amber-50);border-color:#F1DB86;color:#5B4300">${icon('cloud-off', 's20')}<div><b>Tanpa sinyal.</b>Tersimpan di perangkat. Akan dikirim saat tersambung.</div></div>` : ''}${S.queue.slice().reverse().map((q) => `<div class="qitem"><div><b>${esc(q.judul)}</b><small>${esc(q.jenis.join(', '))} · ${q.foto} foto · ${fmt.time(q.waktu)}</small></div>${q.status === 'terkirim' ? badge('lolos', 'Terkirim') : q.status === 'mengirim' ? '<span class="badge none">Mengirim</span>' : `<span class="badge warn">${icon('clock')}Di perangkat</span>`}</div>`).join('')}${pending() && !S.offline ? '<button class="btn primary block" data-flush>Kirim sekarang</button>' : ''}`
      : `<div class="empty">${icon('upload')}<b>Antrean kosong</b><p>Bukti yang Anda simpan akan muncul di sini, lengkap dengan status kirimnya.</p><button class="btn" data-tab="tugas">Lihat tugas</button></div>`;

    const flush = () => {
      const p = S.queue.filter((q) => q.status === 'lokal');
      if (!p.length) return;
      p.forEach((q) => (q.status = 'mengirim')); draw();
      setTimeout(() => { p.forEach((q) => (q.status = 'terkirim')); save(); draw(); toast(`${p.length} laporan terkirim. Menunggu dua pemeriksa.`); }, 1200);
    };
    const bind = () => {
      const $ = (s) => phone.querySelector(s);
      phone.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { S.tab = b.dataset.tab; draw(); });
      phone.querySelector('[data-net]').onclick = () => { S.offline = !S.offline; save(); toast(S.offline ? 'Mode luring. Bukti disimpan di perangkat.' : 'Tersambung kembali.', S.offline ? 'cloud-off' : 'cloud'); if (!S.offline) flush(); else draw(); };
      phone.querySelector('[data-back]')?.addEventListener('click', () => { S.task = null; S.form = null; draw(); });
      phone.querySelector('[data-flush]')?.addEventListener('click', flush);
      phone.querySelectorAll('[data-task]').forEach((b) => b.onclick = () => { const t = tasks.find((x) => x.id === b.dataset.task); if (t.kunci) { toast('Area ini masih terbakar. Tugas dikunci demi keselamatan.', 'lock'); return; } S.task = t.id; S.form = null; draw(); });
      const c = $('#consent'); if (c) { c.onchange = () => ($('#start').disabled = !c.checked); $('#start').onclick = () => { S.onboarded = true; save(); draw(); }; }
      if (S.task) {
        const f = S.form; const t = tasks.find((x) => x.id === S.task);
        phone.querySelectorAll('[data-j]').forEach((b) => b.onclick = () => { const j = b.dataset.j; f.jenis = f.jenis.includes(j) ? f.jenis.filter((x) => x !== j) : [...f.jenis, j]; if (!f.jenis.length) f.jenis = [j]; f.note = $('#note').value; draw(); });
        phone.querySelectorAll('[data-p]').forEach((b) => b.onclick = () => { const i = +b.dataset.p; f.foto = i < f.foto ? i : i + 1; f.note = $('#note').value; draw(); });
        $('#safe').onchange = (e) => { f.safe = e.target.checked; f.note = $('#note').value; draw(); };
        $('#save').onclick = () => {
          S.queue.push({ id: 'L-' + Date.now(), judul: t.judul, jenis: f.jenis, foto: f.foto, waktu: new Date().toISOString(), status: 'lokal' });
          S.task = null; S.form = null; S.tab = 'antrean'; save();
          if (S.offline) { toast('Tersimpan di perangkat. Akan dikirim saat tersambung.', 'cloud-off'); draw(); } else { flush(); }
        };
      }
    };
    draw();
    signal.addEventListener('abort', () => {});
  };
  return { title: 'Aplikasi relawan', html, mount };
}

/* ================= Konsol koordinator ================= */
export async function koordinator(ctx) {
  const [cs, evR, nodesR] = await Promise.all([ctx.concessions(), api('/api/evidence'), api('/api/iot/nodes')]);
  const cname = (id) => cs.find((c) => c.id === id)?.nama.replace('PT ', '') || id;
  const all = evR.hasil;
  const dec = store.get('keputusan', {});
  const reb = store.get('sanggahan-status', {});
  const S = { tab: 'antrean', sel: null };
  const waiting = () => all.filter((e) => e.status.startsWith('menunggu') && !dec[e.id]);
  const nearest = (e) => nodesR.nodes.filter((n) => n.konsesi === e.konsesi).map((n) => ({ n, d: Math.hypot(n.x - e.x, n.y - e.y) })).sort((a, b) => a.d - b.d)[0]?.n;
  const auditSeed = [['2026-11-27 16:02', 'Pemeriksa P-03', 'Setujui bukti', 'BR-0127', 'menunggu-2 → lolos'], ['2026-11-26 11:40', 'Pemeriksa P-01', 'Tolak bukti', 'BR-0133', 'menunggu-1 → ditolak (foto buram)'], ['2026-11-24 09:15', 'Koordinator K-01', 'Terima sanggahan', 'KAM-SG-01', 'terbuka → ditelaah'], ['2026-11-18 14:20', 'Sistem', 'Buat tugas', 'T-231', 'baru']];

  const html = `<div class="wrap"><div class="app-top"><div><h1>Konsol koordinator</h1><p class="muted" style="margin-top:4px">Pak Dani · kampus mitra · 30 relawan</p></div><div class="seg" role="tablist" aria-label="Bagian konsol">${[['antrean', 'Antrean verifikasi'], ['sanggahan', 'Sanggahan'], ['audit', 'Log audit']].map(([k, l]) => `<button role="tab" data-t="${k}" aria-pressed="${k === 'antrean'}">${l}</button>`).join('')}</div></div>
    <dl class="kpis" id="kpis"></dl><div id="pane"></div></div>`;

  const mount = (root) => {
    const pane = root.querySelector('#pane');
    const kpis = () => {
      const lolos = all.filter((e) => e.status === 'lolos').length + Object.values(dec).filter((d) => d.k === 'setuju').length;
      const tolak = all.filter((e) => e.status === 'ditolak').length + Object.values(dec).filter((d) => d.k === 'tolak').length;
      root.querySelector('#kpis').innerHTML = `<div><dt>Menunggu tinjauan</dt><dd>${waiting().length}<small>tenggat 7 hari</small></dd></div><div><dt>Lolos verifikasi</dt><dd>${Math.round((lolos / (lolos + tolak || 1)) * 100)}%<small>target pilot 80%</small></dd></div><div><dt>Deteksi ke rapor</dt><dd>5 hari<small>median, target 7 hari</small></dd></div><div><dt>Relawan aktif</dt><dd>27 dari 30<small>30 hari terakhir</small></dd></div>`;
    };
    const antrean = () => {
      const q = waiting();
      if (!q.length) return `<div class="panel" style="margin-top:20px"><div class="empty">${icon('check-circle')}<b>Antrean kosong</b><p>Semua laporan sudah ditinjau. Laporan baru akan masuk ke sini.</p></div></div>`;
      if (!S.sel || !q.find((e) => e.id === S.sel)) S.sel = q[0].id;
      const e = q.find((x) => x.id === S.sel);
      const n = nearest(e);
      return `<div class="split"><div class="queue" role="listbox" aria-label="Antrean verifikasi">${q.map((x) => `<button class="queue-item" role="option" data-id="${x.id}" aria-current="${x.id === S.sel}"><span class="thumb">${icon('camera', 's16')}</span><span><b>${x.id} · ${esc(x.jenis)}</b><small>${esc(cname(x.konsesi))}</small><small>${fmt.dt(x.waktu)} · ${esc(x.relawan)}</small></span></button>`).join('')}</div>
        <div class="preview"><div class="row between"><h2 style="font-size:22px">${e.id} · ${esc(e.jenis)}</h2>${badge(e.status)}</div>
          <div class="photo-big"><span>${icon('eye', 's16')}Pratinjau foto, wajah dikaburkan otomatis</span></div>
          <div class="meta-grid"><div class="kv">Waktu perangkat<b>${fmt.dt(e.waktu)}</b></div><div class="kv">Koordinat<b>${fmt.coord(e.lat, e.lon)}</b></div><div class="kv">Pelapor<b>${esc(e.relawan)}</b></div><div class="kv" style="grid-column:1/-1">SHA-256 (dihitung server)<b style="font-size:12px;font-weight:500">${e.sha256}</b></div></div>
          ${n ? `<div class="note-bar">${icon('radio', 's20')}<p><b>Sensor terdekat ${n.id}</b> mencatat muka air ${fmt.n(Math.abs(n.tmat), 1)} cm dan suhu ${fmt.n(n.suhu, 1)} °C. Data otomatis ini hanya pembanding, bukan pengganti penilaian Anda.</p></div>` : ''}
          <div class="decision"><p class="small muted">${icon('shield', 's16')} Anda tidak melihat keputusan pemeriksa lain sebelum memutuskan.</p>
            <label class="field"><span>Alasan (wajib untuk “Minta ulang” dan “Tolak”)</span><textarea class="input" id="why" rows="2" placeholder="Contoh: foto buram, koordinat di luar titik tugas"></textarea><div class="err-text" id="why-err" hidden>${icon('alert', 's16')}Tulis alasan singkat agar relawan tahu apa yang perlu diperbaiki.</div></label>
            <div class="acts"><button class="btn primary" data-d="setuju">${icon('check', 's16')}Setuju</button><button class="btn" data-d="ulang">${icon('refresh', 's16')}Minta ulang</button><button class="btn danger" data-d="tolak">${icon('x', 's16')}Tolak</button></div></div></div></div>`;
    };
    const sanggahan = () => {
      const c = cs.find((x) => x.id === 'kahayan-agro-mandiri');
      const st = reb['KAM-SG-01'] || 'Ditelaah';
      return `<div class="panel" style="margin-top:20px"><header><h3>${esc(c.nama)}</h3>${badge('ditelaah', st)}</header><div class="rebut"><div><h4>Temuan</h4><p class="small">Sekitar 180 ha dari 320 ha rehabilitasi yang dilaporkan berupa tanaman muda yang mati atau belum tumbuh.</p><p class="when">3 Nov 2026 · BR-0231, BR-0233, BR-0236</p></div><div><h4>Sanggahan</h4><p class="small">Sebagian tanaman mati karena kemarau panjang dan sudah disulam pada 5 sampai 8 November. Peta penyulaman dan 14 foto berlokasi dilampirkan.</p><p class="when">10 Nov 2026 · batas hari ke-14: 24 Nov 2026</p></div></div>
        <div class="body row" style="border-top:1px solid var(--line)"><span class="small muted">Putusan koordinator:</span>${['Diterima', 'Diterima sebagian', 'Ditolak'].map((s) => `<button class="btn sm" data-r="${s}">${s}</button>`).join('')}</div></div>`;
    };
    const audit = () => {
      const rows = [...Object.entries(dec).map(([id, d]) => [fmt.dt(d.waktu), 'Koordinator K-01', { setuju: 'Setujui bukti', ulang: 'Minta ulang', tolak: 'Tolak bukti' }[d.k], id, `menunggu → ${d.k}${d.alasan ? ' (' + d.alasan + ')' : ''}`]).reverse(), ...auditSeed.map((r) => [fmt.date(r[0].slice(0, 10)) + ', ' + r[0].slice(11), ...r.slice(1)])];
      return `<div class="panel tight table-wrap" style="margin-top:20px"><table class="t"><caption class="sr-only">Log audit</caption><thead><tr><th>Waktu</th><th>Pelaku</th><th>Aksi</th><th>Entitas</th><th>Perubahan</th></tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table><p class="xs muted" style="padding:12px 16px;border-top:1px solid var(--line)">Log hanya bisa ditambah. Tidak ada tombol ubah atau hapus.</p></div>`;
    };
    const draw = () => {
      kpis();
      pane.innerHTML = S.tab === 'antrean' ? antrean() : S.tab === 'sanggahan' ? sanggahan() : audit();
      pane.querySelectorAll('.queue-item').forEach((b) => b.onclick = () => { S.sel = b.dataset.id; draw(); });
      pane.querySelectorAll('[data-d]').forEach((b) => b.onclick = () => {
        const why = pane.querySelector('#why'); const k = b.dataset.d;
        if (k !== 'setuju' && !why.value.trim()) { why.setAttribute('aria-invalid', 'true'); pane.querySelector('#why-err').hidden = false; why.focus(); return; }
        dec[S.sel] = { k, alasan: why.value.trim(), waktu: new Date().toISOString() }; store.set('keputusan', dec);
        toast(k === 'setuju' ? `${S.sel} disetujui. Menunggu keputusan pemeriksa lain.` : k === 'ulang' ? `${S.sel}: relawan diminta mengulang.` : `${S.sel} ditolak. Alasan tercatat di log audit.`);
        draw();
      });
      pane.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { reb['KAM-SG-01'] = b.dataset.r; store.set('sanggahan-status', reb); toast(`Putusan “${b.dataset.r}” dicatat. Kedua pihak tetap tampil berdampingan.`); draw(); });
    };
    root.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.tab = b.dataset.t; root.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', x === b)); draw(); });
    draw();
  };
  return { title: 'Konsol koordinator', html, mount };
}

/* ================= Portal pemegang izin ================= */
export async function izin(ctx) {
  const cs = await ctx.concessions();
  const c = cs.find((x) => x.id === 'kahayan-agro-mandiri');
  const st = store.get('izin', { sanggah: {}, bukti: [] });
  const findings = [
    { id: 'TM-01', judul: 'Luas rehabilitasi vegetasi (K2): sekitar 180 ha dari 320 ha belum tumbuh', terbit: '2026-11-03', batas: '2026-11-17', terjawab: true },
    { id: 'TM-02', judul: 'Pemantauan muka air (K3): 1 dari 3 sensor mencatat muka air di bawah ambang 40 cm', terbit: '2026-11-28', batas: '2026-12-12', terjawab: false },
  ];
  const html = `<div class="wrap"><div class="app-top"><div><h1>Portal pemegang izin</h1><p class="muted" style="margin-top:4px">${esc(c.nama)} · akses dengan undangan</p></div><span class="badge none">${icon('lock')}Masuk lewat undangan koordinator</span></div>
    <div class="note-bar" role="note">${icon('scale', 's20')}<p>Sanggahan Anda akan tampil berdampingan dengan temuan di halaman rapor. Anda punya 14 hari sejak temuan terbit.</p></div>
    <div class="panel" style="margin-top:20px"><header><h3>Temuan</h3></header><div id="finds"></div></div>
    <div class="panel" style="margin-top:24px"><header><h3>Unggah bukti pemulihan</h3></header><div class="body">
      <form id="bf" class="stack" style="--gap:16px;max-width:560px" novalidate>
        <label class="field"><span>Kewajiban</span><select class="input" id="kw">${c ? ['K1 Penutupan kanal drainase', 'K2 Rehabilitasi vegetasi (320 ha)', 'K3 Pemantauan muka air'].map((k) => `<option>${k}</option>`).join('') : ''}</select></label>
        <div class="drop" id="drop" role="button" tabindex="0">${icon('upload', 's24')}<p style="margin-top:6px">Pilih foto, dokumen, atau berkas koordinat</p><p class="xs">Foto berlokasi diterima. Metadata di luar titik tugas dihapus.</p></div>
        <label class="field"><span>Keterangan</span><textarea class="input" id="ket" placeholder="Apa yang dilakukan, di mana, dan kapan"></textarea></label>
        <div><button class="btn primary" type="submit">Kirim bukti</button></div></form>
      <ul id="bl" style="margin:20px 0 0;padding:0;list-style:none;display:grid;gap:8px"></ul></div></div></div>`;
  const mount = (root) => {
    const finds = root.querySelector('#finds');
    const drawF = () => {
      finds.innerHTML = findings.map((f) => {
        const sent = f.terjawab || st.sanggah[f.id];
        const d = daysUntil(f.batas);
        return `<div class="finding"><div class="row between"><div><b>${f.id}</b> <span class="xs muted">terbit ${fmt.date(f.terbit)}</span><p style="margin-top:4px">${esc(f.judul)}</p></div>${sent ? badge('diperselisihkan', 'Sanggahan diajukan') : `<span class="countdown">${icon('clock', 's16')}Batas ${fmt.date(f.batas)}, ${d} hari lagi</span>`}</div>
          ${sent ? `<p class="small muted">${st.sanggah[f.id] ? esc(st.sanggah[f.id]) : 'Sanggahan diterima 10 Nov 2026 dan sedang ditelaah koordinator.'}</p>` : `<form data-f="${f.id}" class="stack" style="--gap:12px" novalidate><button type="button" class="btn sm" data-open>Sanggah</button><div hidden data-box class="stack" style="--gap:12px"><label class="field"><span>Isi sanggahan</span><textarea class="input" name="isi" placeholder="Jelaskan keberatan Anda dan lampirkan bukti"></textarea><div class="err-text" hidden>${icon('alert', 's16')}Isi sanggahan belum diisi. Tulis keberatan Anda dengan singkat.</div></label><div class="row"><button class="btn primary sm" type="submit">Kirim sanggahan</button><button class="btn sm ghost" type="button" data-cancel>Batal</button></div></div></form>`}</div>`;
      }).join('');
      finds.querySelectorAll('form[data-f]').forEach((fm) => {
        const box = fm.querySelector('[data-box]'); const open = fm.querySelector('[data-open]');
        open.onclick = () => { box.hidden = false; open.hidden = true; box.querySelector('textarea').focus(); };
        fm.querySelector('[data-cancel]').onclick = () => { box.hidden = true; open.hidden = false; };
        fm.onsubmit = (e) => {
          e.preventDefault(); const ta = fm.querySelector('textarea');
          if (!ta.value.trim()) { ta.setAttribute('aria-invalid', 'true'); fm.querySelector('.err-text').hidden = false; ta.focus(); return; }
          st.sanggah[fm.dataset.f] = ta.value.trim(); store.set('izin', st); toast('Sanggahan terkirim. Akan tampil berdampingan dengan temuan.'); drawF();
        };
      });
    };
    const drawB = () => { root.querySelector('#bl').innerHTML = st.bukti.map((b) => `<li class="qitem"><div><b>${esc(b.kw)}</b><small>${esc(b.ket)} · ${fmt.date(b.waktu)}</small></div>${badge('bukti')}</li>`).join(''); };
    root.querySelector('#drop').onclick = () => toast('Contoh: berkas dipilih dari perangkat.', 'upload');
    root.querySelector('#bf').onsubmit = (e) => {
      e.preventDefault(); const k = root.querySelector('#ket');
      if (!k.value.trim()) { k.setAttribute('aria-invalid', 'true'); k.focus(); toast('Isi keterangan dulu agar pemeriksa tahu konteks bukti.', 'alert'); return; }
      k.removeAttribute('aria-invalid');
      st.bukti.push({ kw: root.querySelector('#kw').value, ket: k.value.trim(), waktu: new Date().toISOString() }); store.set('izin', st); k.value = ''; drawB();
      toast('Bukti terkirim. Status berubah hanya setelah diperiksa lapangan.');
    };
    drawF(); drawB();
  };
  return { title: 'Portal pemegang izin', html, mount };
}
