const path = require('path');
const express = require('express');
const D = require('./server/data');
const iot = require('./server/iot');

const app = express();
const PORT = process.env.PORT || 3000;
app.disable('x-powered-by');

const meta = () => ({ versi: D.VERSI, diperbarui_pada: D.DIPERBARUI, catatan: 'Data simulasi pilot. Nama dan angka fiktif, untuk demonstrasi antarmuka.' });

const publicSummary = (c) => ({
  id: c.id, nama: c.nama, jenis: c.jenis, kabupaten: c.kabupaten, noSk: c.noSk,
  luasHa: c.luasHa, terbakarHa: c.terbakarHa, persenTerbakar: +((c.terbakarHa / c.luasHa) * 100).toFixed(1),
  statusVerifikasi: c.statusVerifikasi, progres: c.progres, tenggat: c.sanksi.tenggat,
  sanksi: c.sanksi.jenis, diperbarui: c.diperbarui, poligon: c.poligon, bekasBakar: c.bekasBakar,
  tenggatLewat: new Date(c.sanksi.tenggat) < new Date('2026-11-30'),
});

// ---- API publik ----
app.get('/api/concessions', (req, res) => {
  const q = (req.query.q || '').toString().trim().toLowerCase();
  let list = D.concessions;
  if (q) list = list.filter((c) => (c.nama + ' ' + c.kabupaten + ' ' + c.jenis).toLowerCase().includes(q));
  res.json({ ...meta(), sumber: 'Basis data BARA', hasil: list.map(publicSummary) });
});

app.get('/api/concessions/:id/report', (req, res) => {
  const c = D.concessions.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ pesan: 'Konsesi tidak ditemukan. Cari lagi dari daftar konsesi.' });
  res.json({
    ...meta(), sumber: 'Basis data BARA; citra Sentinel-2; peninjauan dua pemeriksa',
    ...publicSummary(c), kewajiban: c.kewajiban, timeline: c.timeline, sanggahan: c.sanggahan,
    tutupanAwanPersen: c.awan, bukti: D.evidence[c.id], sensor: iot.summaryFor(c.id),
    titikPanas: D.hotspots.filter((h) => h.konsesi === c.id),
  });
});

app.get('/api/concessions/:id/events', (req, res) => {
  const c = D.concessions.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ pesan: 'Konsesi tidak ditemukan.' });
  res.json({ ...meta(), sumber: 'Citra Sentinel-2', kejadian: c.timeline.filter((t) => t.jenis === 'api'), bekasBakar: c.bekasBakar, tutupanAwanPersen: c.awan });
});

app.get('/api/hotspots', (req, res) => res.json({ ...meta(), sumber: 'SiPongi dan NASA FIRMS (simulasi)', hasil: D.hotspots }));
app.get('/api/tasks', (req, res) => res.json({ ...meta(), hasil: D.tasks }));
app.get('/api/evidence', (req, res) => res.json({ ...meta(), hasil: Object.entries(D.evidence).flatMap(([cid, rows]) => rows.map((r) => ({ ...r, konsesi: cid }))) }));

app.get('/api/export/:id.geojson', (req, res) => {
  const c = D.concessions.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).json({ pesan: 'Konsesi tidak ditemukan.' });
  const ring = (pts) => { const r = pts.split(' ').map((p) => { const [x, y] = p.split(',').map(Number); const g = D.toGeo(x, y); return [g.lon, g.lat]; }); r.push(r[0]); return [r]; };
  res.set('Content-Disposition', `attachment; filename="${c.id}.geojson"`).json({
    type: 'FeatureCollection',
    properties: { versi: D.VERSI, diperbarui_pada: D.DIPERBARUI, sumber: 'BARA (data simulasi pilot)' },
    features: [
      { type: 'Feature', properties: { jenis: 'batas_konsesi', nama: c.nama }, geometry: { type: 'Polygon', coordinates: ring(c.poligon) } },
      { type: 'Feature', properties: { jenis: 'bekas_bakar', luas_ha: c.terbakarHa }, geometry: { type: 'Polygon', coordinates: ring(c.bekasBakar) } },
      ...D.evidence[c.id].map((e) => ({ type: 'Feature', properties: { jenis: 'bukti', id: e.id, status: e.statusLabel, waktu: e.waktu, relawan: e.relawan }, geometry: { type: 'Point', coordinates: [e.lon, e.lat] } })),
    ],
  });
});

app.get('/api/export/:id.csv', (req, res) => {
  const c = D.concessions.find((x) => x.id === req.params.id);
  if (!c) return res.status(404).type('text').send('Konsesi tidak ditemukan.');
  const head = ['id', 'jenis', 'waktu', 'lat', 'lon', 'relawan', 'status', 'sha256'];
  const rows = D.evidence[c.id].map((e) => [e.id, e.jenis, e.waktu, e.lat, e.lon, e.relawan, e.statusLabel, e.sha256].join(','));
  res.set({ 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${c.id}.csv"` })
    .send(`# versi ${D.VERSI}; diperbarui ${D.DIPERBARUI}; data simulasi pilot\n${head.join(',')}\n${rows.join('\n')}\n`);
});

iot.mount(app, express);

app.get('/healthz', (req, res) => res.json({ ok: true, versi: D.VERSI }));

// ---- Berkas statis ----
app.use(express.static(path.join(__dirname, 'public'), {
  extensions: ['html'],
  setHeaders: (res, p) => {
    if (/\.(woff2|png|webp|svg)$/.test(p)) res.set('Cache-Control', 'public, max-age=604800, immutable');
    else if (p.endsWith('sw.js')) res.set('Cache-Control', 'no-cache');
  },
}));

app.use('/api', (req, res) => res.status(404).json({ pesan: 'Jalur API tidak ada. Lihat daftar di halaman Data.' }));
// SPA fallback (router memakai hash, tetapi tautan langsung ke /rapor/... ikut dilayani)
app.use((req, res) => res.sendFile(path.join(__dirname, 'public', 'index.html')));

app.listen(PORT, () => console.log(`BARA berjalan di http://localhost:${PORT}`));
