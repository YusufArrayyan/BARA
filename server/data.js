// Data simulasi pilot BARA. Semua nama perusahaan, nomor SK, dan angka di sini FIKTIF
// dan hanya untuk demonstrasi antarmuka. Bukan temuan atau tuduhan terhadap pihak mana pun.

const VERSI = '2026.11.30-pilot';
const DIPERBARUI = '2026-11-30T06:00:00+07:00';

// Kotak peta skematis 1000 x 700. Koordinat geografis dihitung dari kotak ini
// (sekitar Kabupaten Pulang Pisau, Kalimantan Tengah).
const GEO = { lat0: -2.52, lat1: -2.98, lon0: 113.78, lon1: 114.46 };
const toGeo = (x, y) => ({
  lat: +(GEO.lat0 + (GEO.lat1 - GEO.lat0) * (y / 700)).toFixed(5),
  lon: +(GEO.lon0 + (GEO.lon1 - GEO.lon0) * (x / 1000)).toFixed(5),
});

const concessions = [
  {
    id: 'rawa-sebangau-lestari',
    nama: 'PT Rawa Sebangau Lestari',
    jenis: 'PBPH Hutan Tanaman',
    noSk: 'SK.000/MENLHK/FIKTIF/2019',
    kabupaten: 'Pulang Pisau',
    luasHa: 18400,
    terbakarHa: 2140,
    poligon: '90,180 330,120 470,200 500,390 420,520 210,540 80,400',
    bekasBakar: '170,300 330,250 440,330 430,450 300,480 200,420',
    sanksi: {
      jenis: 'Paksaan pemerintah dan pemulihan lahan',
      tanggal: '2026-03-12',
      tenggat: '2027-06-30',
    },
    statusVerifikasi: 'terverifikasi',
    progres: 38,
    diperbarui: '2026-11-27',
    kewajiban: [
      { kode: 'K1', nama: 'Penyekatan kanal (24 sekat)', status: 'terverifikasi', catatan: '15 dari 24 sekat terpasang dan diperiksa' },
      { kode: 'K2', nama: 'Pembasahan kembali gambut', status: 'diperiksa', catatan: 'Pemeriksaan lapangan kuartal 4 berjalan' },
      { kode: 'K3', nama: 'Penanaman jenis asli (800 ha)', status: 'bukti', catatan: 'Perusahaan mengunggah bukti 12 Nov 2026' },
      { kode: 'K4', nama: 'Menara dan regu pemadam', status: 'terverifikasi', catatan: '2 menara dan 1 regu terdata' },
    ],
    timeline: [
      { tgl: '2019-05-20', jenis: 'izin', judul: 'Izin PBPH diterbitkan', sumber: 'SK izin (permohonan informasi publik)' },
      { tgl: '2025-09-14', jenis: 'api', judul: 'Bekas bakar 2.140 ha terdeteksi', sumber: 'Citra Sentinel-2, 14 Sep 2025' },
      { tgl: '2026-03-12', jenis: 'sanksi', judul: 'Sanksi paksaan pemerintah dijatuhkan', sumber: 'Surat keputusan instansi pengawas' },
      { tgl: '2027-06-30', jenis: 'tenggat', judul: 'Tenggat pemulihan', sumber: 'Surat keputusan sanksi' },
      { tgl: '2026-11-27', jenis: 'pemulihan', judul: 'Progres terverifikasi 38%', sumber: 'Peninjauan dua pemeriksa, 27 Nov 2026' },
    ],
    sanggahan: null,
    awan: 12,
  },
  {
    id: 'kahayan-agro-mandiri',
    nama: 'PT Kahayan Agro Mandiri',
    jenis: 'HGU Perkebunan',
    noSk: 'HGU.000/BPN/FIKTIF/2016',
    kabupaten: 'Pulang Pisau',
    luasHa: 9250,
    terbakarHa: 860,
    poligon: '560,90 850,70 930,210 900,380 700,410 580,300',
    bekasBakar: '640,160 800,140 860,240 780,330 670,300',
    sanksi: {
      jenis: 'Peringatan tertulis dan kewajiban rehabilitasi',
      tanggal: '2026-04-02',
      tenggat: '2027-03-15',
    },
    statusVerifikasi: 'diperselisihkan',
    progres: 54,
    diperbarui: '2026-11-24',
    kewajiban: [
      { kode: 'K1', nama: 'Penutupan kanal drainase', status: 'terverifikasi', catatan: 'Seluruh 9 titik diperiksa' },
      { kode: 'K2', nama: 'Rehabilitasi vegetasi (320 ha)', status: 'diperiksa', catatan: 'Luas tanam yang dilaporkan diperselisihkan' },
      { kode: 'K3', nama: 'Pemantauan muka air', status: 'terverifikasi', catatan: '3 sensor aktif sejak Agt 2026' },
    ],
    timeline: [
      { tgl: '2016-09-01', jenis: 'izin', judul: 'HGU diterbitkan', sumber: 'SK HGU (permohonan informasi publik)' },
      { tgl: '2025-09-30', jenis: 'api', judul: 'Bekas bakar 860 ha terdeteksi', sumber: 'Citra Sentinel-2, 30 Sep 2025' },
      { tgl: '2026-04-02', jenis: 'sanksi', judul: 'Peringatan tertulis diterbitkan', sumber: 'Surat keputusan instansi pengawas' },
      { tgl: '2026-11-10', jenis: 'sanggah', judul: 'Pemegang izin menyanggah luas tanam', sumber: 'Portal sanggahan, 10 Nov 2026' },
      { tgl: '2027-03-15', jenis: 'tenggat', judul: 'Tenggat pemulihan', sumber: 'Surat keputusan sanksi' },
    ],
    sanggahan: {
      batas: '2026-11-24',
      status: 'Ditelaah',
      temuan: {
        isi: 'Hasil pemeriksaan lapangan mencatat sekitar 180 ha dari 320 ha rehabilitasi yang dilaporkan berupa tanaman muda yang mati atau belum tumbuh.',
        bukti: 'Bukti BR-0231, BR-0233, BR-0236 (3 laporan lolos)',
        tanggal: '2026-11-03',
      },
      balasan: {
        isi: 'Sebagian tanaman mati karena kemarau panjang dan sudah disulam pada 5 sampai 8 November. Kami melampirkan peta penyulaman dan 14 foto berlokasi.',
        bukti: 'Berkas peta penyulaman, 14 foto berlokasi',
        tanggal: '2026-11-10',
      },
    },
    awan: 41,
  },
  {
    id: 'mentaya-hijau-persada',
    nama: 'PT Mentaya Hijau Persada',
    jenis: 'PBPH Hutan Alam',
    noSk: 'SK.000/MENLHK/FIKTIF/2017',
    kabupaten: 'Pulang Pisau',
    luasHa: 22700,
    terbakarHa: 3310,
    poligon: '540,470 760,450 940,520 900,640 650,660 520,590',
    bekasBakar: '600,520 760,500 880,560 820,620 680,610',
    sanksi: {
      jenis: 'Paksaan pemerintah dan pemulihan lahan',
      tanggal: '2026-02-20',
      tenggat: '2026-10-01',
    },
    statusVerifikasi: 'belum',
    progres: 21,
    diperbarui: '2026-11-18',
    kewajiban: [
      { kode: 'K1', nama: 'Penyekatan kanal (31 sekat)', status: 'tidak-sesuai', catatan: '6 dari 31 sekat terpasang, tenggat lewat' },
      { kode: 'K2', nama: 'Pembasahan kembali gambut', status: 'belum', catatan: 'Belum ada bukti diunggah' },
      { kode: 'K3', nama: 'Penanaman jenis asli (1.100 ha)', status: 'belum', catatan: 'Belum ada bukti diunggah' },
    ],
    timeline: [
      { tgl: '2017-03-08', jenis: 'izin', judul: 'Izin PBPH diterbitkan', sumber: 'SK izin (permohonan informasi publik)' },
      { tgl: '2025-10-26', jenis: 'api', judul: 'Bekas bakar 3.310 ha terdeteksi', sumber: 'Citra Sentinel-2, 26 Okt 2025' },
      { tgl: '2026-02-20', jenis: 'sanksi', judul: 'Sanksi paksaan pemerintah dijatuhkan', sumber: 'Surat keputusan instansi pengawas' },
      { tgl: '2026-10-01', jenis: 'tenggat', judul: 'Tenggat pemulihan terlewat', sumber: 'Surat keputusan sanksi' },
      { tgl: '2026-11-18', jenis: 'pemulihan', judul: 'Progres 21%, menunggu pemeriksa kedua', sumber: 'Peninjauan pemeriksa 1, 18 Nov 2026' },
    ],
    sanggahan: null,
    awan: 63,
  },
];

// Titik panas (sumber: SiPongi / FIRMS, disimulasikan). aktif = terdeteksi dalam 24 jam terakhir.
const hotspots = [
  { id: 'H-1', x: 760, y: 560, aktif: true, konsesi: 'mentaya-hijau-persada', waktu: '2026-11-30T04:12:00+07:00', sumber: 'VIIRS NOAA-20', kepercayaan: 'tinggi' },
  { id: 'H-2', x: 700, y: 585, aktif: true, konsesi: 'mentaya-hijau-persada', waktu: '2026-11-30T04:12:00+07:00', sumber: 'VIIRS NOAA-20', kepercayaan: 'nominal' },
  { id: 'H-3', x: 300, y: 300, aktif: false, konsesi: 'rawa-sebangau-lestari', waktu: '2026-11-21T13:40:00+07:00', sumber: 'MODIS Aqua', kepercayaan: 'nominal' },
  { id: 'H-4', x: 780, y: 230, aktif: false, konsesi: 'kahayan-agro-mandiri', waktu: '2026-11-19T02:05:00+07:00', sumber: 'VIIRS Suomi NPP', kepercayaan: 'rendah' },
];

// Simpul sensor IoT. baseline = nilai tengah simulasi.
const sensors = [
  { id: 'SN-A01', konsesi: 'rawa-sebangau-lestari', nama: 'Sekat kanal 7', x: 250, y: 260, tmat: -28, lembap: 78, suhu: 29.5, pm25: 22 },
  { id: 'SN-A02', konsesi: 'rawa-sebangau-lestari', nama: 'Tepi bekas bakar utara', x: 360, y: 235, tmat: -36, lembap: 71, suhu: 30.2, pm25: 26 },
  { id: 'SN-A03', konsesi: 'rawa-sebangau-lestari', nama: 'Petak tanam 3', x: 330, y: 400, tmat: -44, lembap: 63, suhu: 31.0, pm25: 24 },
  { id: 'SN-A04', konsesi: 'rawa-sebangau-lestari', nama: 'Pos regu pemadam', x: 190, y: 470, tmat: -31, lembap: 74, suhu: 29.8, pm25: 20 },
  { id: 'SN-B01', konsesi: 'kahayan-agro-mandiri', nama: 'Penutupan kanal 2', x: 680, y: 210, tmat: -33, lembap: 72, suhu: 30.4, pm25: 28 },
  { id: 'SN-B02', konsesi: 'kahayan-agro-mandiri', nama: 'Petak rehabilitasi 1', x: 790, y: 290, tmat: -47, lembap: 61, suhu: 31.6, pm25: 31 },
  { id: 'SN-B03', konsesi: 'kahayan-agro-mandiri', nama: 'Batas selatan', x: 740, y: 370, tmat: -38, lembap: 69, suhu: 30.1, pm25: 27 },
  { id: 'SN-C01', konsesi: 'mentaya-hijau-persada', nama: 'Kanal induk', x: 640, y: 540, tmat: -52, lembap: 55, suhu: 33.0, pm25: 64 },
  { id: 'SN-C02', konsesi: 'mentaya-hijau-persada', nama: 'Tepi titik panas', x: 740, y: 575, tmat: -61, lembap: 49, suhu: 38.4, pm25: 142 },
  { id: 'SN-C03', konsesi: 'mentaya-hijau-persada', nama: 'Jalan angkut timur', x: 860, y: 590, tmat: -49, lembap: 57, suhu: 32.2, pm25: 58 },
];

const evidenceTemplates = {
  'rawa-sebangau-lestari': [
    ['BR-0118', 'Muka air', '2026-11-22T09:14', 330, 410, 'R-014', 'lolos'],
    ['BR-0119', 'Tutupan', '2026-11-22T09:31', 340, 395, 'R-014', 'lolos'],
    ['BR-0124', 'Tanda bakar', '2026-11-23T10:02', 300, 300, 'R-021', 'lolos'],
    ['BR-0127', 'Muka air', '2026-11-24T08:48', 250, 262, 'R-009', 'lolos'],
    ['BR-0131', 'Tutupan', '2026-11-26T11:20', 410, 330, 'R-021', 'menunggu-2'],
    ['BR-0133', 'Tanda bakar', '2026-11-27T07:55', 190, 470, 'R-030', 'ditolak'],
  ],
  'kahayan-agro-mandiri': [
    ['BR-0231', 'Tutupan', '2026-11-03T08:10', 700, 200, 'R-006', 'lolos'],
    ['BR-0233', 'Tutupan', '2026-11-03T08:44', 720, 245, 'R-006', 'lolos'],
    ['BR-0236', 'Muka air', '2026-11-03T09:30', 790, 292, 'R-017', 'lolos'],
    ['BR-0241', 'Tutupan', '2026-11-18T10:05', 760, 260, 'R-017', 'menunggu-2'],
    ['BR-0244', 'Tanda bakar', '2026-11-20T09:12', 820, 310, 'R-006', 'menunggu-1'],
  ],
  'mentaya-hijau-persada': [
    ['BR-0312', 'Muka air', '2026-11-15T09:00', 640, 540, 'R-022', 'lolos'],
    ['BR-0313', 'Tanda bakar', '2026-11-15T09:40', 690, 520, 'R-022', 'lolos'],
    ['BR-0318', 'Tutupan', '2026-11-18T10:30', 840, 590, 'R-028', 'menunggu-2'],
  ],
};

const statusBukti = {
  lolos: 'Lolos',
  'menunggu-1': 'Menunggu pemeriksa 1',
  'menunggu-2': 'Menunggu pemeriksa 2',
  ditolak: 'Ditolak',
};

const evidence = Object.fromEntries(
  Object.entries(evidenceTemplates).map(([cid, rows]) => [
    cid,
    rows.map(([id, jenis, waktu, x, y, kode, status]) => ({
      id, jenis, waktu: waktu + ':00+07:00', ...toGeo(x, y), x, y, relawan: kode, status,
      statusLabel: statusBukti[status],
      sha256: fakeHash(id),
    })),
  ]),
);

function fakeHash(seed) {
  let h = 2166136261 >>> 0, out = '';
  for (let r = 0; r < 8; r++) {
    for (const c of seed + r) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
    out += h.toString(16).padStart(8, '0');
  }
  return out;
}

// Tugas relawan simulasi (aplikasi seluler)
const tasks = [
  { id: 'T-211', konsesi: 'rawa-sebangau-lestari', judul: 'Muka air dan tutupan, petak tanam 3', x: 335, y: 405, jarakKm: 1.2, prioritas: 'tinggi', jenis: ['Muka air', 'Tutupan'], terkunci: false },
  { id: 'T-214', konsesi: 'rawa-sebangau-lestari', judul: 'Tanda bakar, tepi utara', x: 360, y: 250, jarakKm: 3.4, prioritas: 'sedang', jenis: ['Tanda bakar'], terkunci: false },
  { id: 'T-220', konsesi: 'kahayan-agro-mandiri', judul: 'Periksa ulang petak rehabilitasi 1', x: 790, y: 300, jarakKm: 6.8, prioritas: 'tinggi', jenis: ['Tutupan', 'Muka air'], terkunci: false },
  { id: 'T-231', konsesi: 'mentaya-hijau-persada', judul: 'Tanda bakar, tepi titik panas', x: 745, y: 570, jarakKm: 9.1, prioritas: 'tinggi', jenis: ['Tanda bakar'], terkunci: true },
];

module.exports = {
  VERSI, DIPERBARUI, GEO, toGeo, concessions, hotspots, sensors, evidence, tasks, statusBukti,
};
