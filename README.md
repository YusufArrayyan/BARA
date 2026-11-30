# BARA · Basis Rapor Api

Platform rapor publik pemulihan konsesi pascakarhutla. Setiap konsesi punya satu halaman rapor yang menautkan izin, kebakaran, sanksi, dan progres pemulihan. Warga memverifikasi lapangan lewat aplikasi seluler, perusahaan boleh menyanggah dengan bukti, dan sensor IoT melengkapi data lapangan.

> Data di repositori ini adalah **simulasi pilot**. Nama perusahaan, nomor SK, dan angka bersifat fiktif.

## Isi
- Situs publik: beranda, peta konsesi, halaman rapor, sensor langsung, metodologi, unduh data
- Aplikasi relawan (PWA, luring dulu), konsol koordinator, portal pemegang izin
- API: konsesi, rapor, ekspor CSV dan GeoJSON, ingest dan stream IoT
- Dokumen: `docs/` (panduan penggunaan PDF, mockup, dokumen alur kerja)

## Menjalankan
```bash
npm install
npm start        # http://localhost:3000
```

## Integrasi IoT
Simpul sensor (muka air tanah, kelembapan, suhu, PM2,5) mengirim lewat LoRaWAN ke gateway, lalu jembatan MQTT meneruskan ke HTTPS:

```bash
curl -X POST http://localhost:3000/api/iot/readings \
  -H "x-api-key: bara-demo-key" -H "content-type: application/json" \
  -d '{"device_id":"SN-C02","metrics":{"tmat":-58,"suhu":36.1,"pm25":96}}'
```
Aliran langsung ada di `GET /api/iot/stream` (Server-Sent Events) dan ditampilkan di halaman Sensor. Sensor di konsesi dengan PM2,5 tinggi atau suhu tanah tidak wajar otomatis mengunci tugas relawan (mode keselamatan). Data sensor adalah petunjuk, bukan bukti terverifikasi.

## Deploy di Render
Repositori ini memuat `blueprint.yaml` (dan salinannya `render.yaml`). Di Render: **New > Blueprint**, pilih repositori ini. Variabel `IOT_API_KEY` dibuat otomatis; salin nilainya ke gateway sensor.

## Desain
Lihat `DESIGN.md` dan `PRODUCT.md`.
