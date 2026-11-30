// Lapisan IoT BARA: simpul sensor lahan gambut -> gateway LoRaWAN -> jembatan MQTT -> HTTPS /api/iot/readings
// Di pilot, pembacaan disimulasikan; kontrak data identik dengan yang dikirim perangkat sungguhan.
const { sensors, toGeo } = require('./data');

const AMBANG_TMAT_CM = 40;   // acuan: muka air tanah gambut tidak boleh lebih dalam dari 40 cm (PP 57/2016)
const AMBANG_PM25 = 100;     // ug/m3, tingkat "tidak sehat" ISPU
const AMBANG_SUHU = 36;      // derajat C di permukaan tanah, tanda panas tidak wajar
const HIST = 48;

const clients = new Set();
const nodes = new Map();

function rand(n) { return (Math.random() - 0.5) * 2 * n; }

function nilaiStatus(m) {
  const flags = [];
  if (Math.abs(m.tmat) > AMBANG_TMAT_CM) flags.push('kering');
  if (m.pm25 >= AMBANG_PM25 || m.suhu >= AMBANG_SUHU) flags.push('asap');
  return flags;
}

function init() {
  const now = Date.now();
  for (const s of sensors) {
    const hist = [];
    for (let i = HIST - 1; i >= 0; i--) {
      const hour = new Date(now - i * 3600e3).getHours();
      const dry = Math.sin(((hour - 6) / 24) * Math.PI * 2) * 0.5;
      hist.push({
        ts: now - i * 3600e3,
        tmat: +(s.tmat - dry * 3 + rand(1)).toFixed(1),
        lembap: +(s.lembap + dry * 2 + rand(1)).toFixed(1),
        suhu: +(s.suhu + dry * 2 + rand(0.4)).toFixed(1),
        pm25: Math.max(5, Math.round(s.pm25 + dry * 6 + rand(3))),
      });
    }
    const last = hist[hist.length - 1];
    nodes.set(s.id, {
      id: s.id, konsesi: s.konsesi, nama: s.nama, x: s.x, y: s.y, ...toGeo(s.x, s.y),
      baterai: 60 + Math.round(Math.random() * 35), rssi: -(95 + Math.round(Math.random() * 20)),
      gateway: s.konsesi.startsWith('rawa') ? 'GW-01' : s.konsesi.startsWith('kahayan') ? 'GW-02' : 'GW-03',
      base: { tmat: s.tmat, lembap: s.lembap, suhu: s.suhu, pm25: s.pm25 },
      cur: last, hist, lastSeen: now, sumber: 'simulasi',
    });
  }
}

function view(n, withHist = false) {
  const flags = nilaiStatus(n.cur);
  const o = {
    id: n.id, konsesi: n.konsesi, nama: n.nama, x: n.x, y: n.y, lat: n.lat, lon: n.lon,
    gateway: n.gateway, baterai: n.baterai, rssi: n.rssi, lastSeen: n.lastSeen,
    tmat: n.cur.tmat, lembap: n.cur.lembap, suhu: n.cur.suhu, pm25: n.cur.pm25,
    flags, sumber: n.sumber,
    spark: n.hist.slice(-24).map((h) => h.tmat),
  };
  if (withHist) o.riwayat = n.hist;
  return o;
}

function apply(id, m, ts, sumber) {
  const n = nodes.get(id);
  if (!n) return null;
  n.cur = { ts, tmat: m.tmat ?? n.cur.tmat, lembap: m.lembap ?? n.cur.lembap, suhu: m.suhu ?? n.cur.suhu, pm25: m.pm25 ?? n.cur.pm25 };
  if (typeof m.baterai === 'number') n.baterai = m.baterai;
  if (typeof m.rssi === 'number') n.rssi = m.rssi;
  n.lastSeen = ts;
  n.sumber = sumber;
  n.hist.push(n.cur);
  if (n.hist.length > HIST * 4) n.hist.shift();
  broadcast({ type: 'reading', node: view(n) });
  return n;
}

function broadcast(msg) {
  const data = `data: ${JSON.stringify(msg)}\n\n`;
  for (const res of clients) res.write(data);
}

function tick() {
  for (const n of nodes.values()) {
    const b = n.base;
    const c = n.cur;
    const next = {
      tmat: +(c.tmat + (b.tmat - c.tmat) * 0.2 + rand(0.5)).toFixed(1),
      lembap: +(c.lembap + (b.lembap - c.lembap) * 0.2 + rand(0.5)).toFixed(1),
      suhu: +(c.suhu + (b.suhu - c.suhu) * 0.25 + rand(0.25)).toFixed(1),
      pm25: Math.max(5, Math.round(c.pm25 + (b.pm25 - c.pm25) * 0.25 + rand(3))),
    };
    n.baterai = Math.max(5, n.baterai - (Math.random() < 0.02 ? 1 : 0));
    apply(n.id, next, Date.now(), 'simulasi');
  }
}

function mount(app, express) {
  init();
  setInterval(tick, 6000).unref();

  app.get('/api/iot/nodes', (req, res) => {
    const list = [...nodes.values()].map((n) => view(n));
    res.json({
      diperbarui_pada: new Date().toISOString(),
      sumber: 'Simpul sensor BARA (simulasi pilot)',
      ambang: { tmat_cm: AMBANG_TMAT_CM, pm25: AMBANG_PM25, suhu_c: AMBANG_SUHU },
      nodes: list,
    });
  });

  app.get('/api/iot/nodes/:id/history', (req, res) => {
    const n = nodes.get(req.params.id);
    if (!n) return res.status(404).json({ pesan: 'Sensor tidak ditemukan. Periksa kode sensor, contohnya SN-A01.' });
    res.json({ diperbarui_pada: new Date().toISOString(), ...view(n, true) });
  });

  app.get('/api/iot/stream', (req, res) => {
    res.set({ 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache, no-transform', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
    res.flushHeaders();
    res.write('retry: 4000\n\n');
    clients.add(res);
    const ping = setInterval(() => res.write(': ping\n\n'), 20000);
    req.on('close', () => { clearInterval(ping); clients.delete(res); });
  });

  // Titik masuk perangkat. Kunci dari variabel lingkungan IOT_API_KEY.
  app.post('/api/iot/readings', express.json({ limit: '16kb' }), (req, res) => {
    const key = process.env.IOT_API_KEY || 'bara-demo-key';
    if (req.get('x-api-key') !== key) {
      return res.status(401).json({ pesan: 'Kunci perangkat tidak valid. Periksa header x-api-key pada gateway.' });
    }
    const { device_id: id, ts, metrics } = req.body || {};
    if (!id || !metrics || typeof metrics !== 'object') {
      return res.status(400).json({ pesan: 'Isi pembacaan belum lengkap. Kirim device_id dan metrics (tmat, lembap, suhu, pm25).' });
    }
    const n = apply(id, metrics, ts ? Date.parse(ts) || Date.now() : Date.now(), 'perangkat');
    if (!n) return res.status(404).json({ pesan: `Perangkat ${id} belum terdaftar. Daftarkan dulu di konsol koordinator.` });
    res.status(202).json({ diterima: true, device_id: id, status: nilaiStatus(n.cur), diperbarui_pada: new Date().toISOString() });
  });
}

function summaryFor(concessionId) {
  const list = [...nodes.values()].filter((n) => n.konsesi === concessionId);
  if (!list.length) return null;
  const avg = (k) => +(list.reduce((s, n) => s + n.cur[k], 0) / list.length).toFixed(1);
  const kering = list.filter((n) => Math.abs(n.cur.tmat) > AMBANG_TMAT_CM).length;
  const asap = list.filter((n) => nilaiStatus(n.cur).includes('asap')).length;
  return { jumlah: list.length, tmat_rata2_cm: avg('tmat'), pm25_rata2: avg('pm25'), di_bawah_ambang: kering, waspada_asap: asap, ambang_cm: AMBANG_TMAT_CM };
}

module.exports = { mount, summaryFor, nodes, view, AMBANG_TMAT_CM, AMBANG_PM25, AMBANG_SUHU };
