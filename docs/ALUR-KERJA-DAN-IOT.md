# Alur kerja BARA dan integrasi IoT

Dokumen ini menyertai video `BARA-Alur-Kerja-dan-Integrasi-IoT.mp4`. Data di seluruh repositori adalah simulasi pilot.

## Alur utama (PRD bagian 7)

1. **Deteksi.** Sistem menarik titik panas (SiPongi, NASA FIRMS) dan citra Sentinel-2, menumpangkannya pada batas konsesi, lalu membuat tugas verifikasi.
2. **Verifikasi.** Relawan merekam foto berlokasi lewat PWA. Tanpa sinyal, bukti disimpan di perangkat dan dikirim otomatis saat tersambung. Server menghitung hash SHA-256 dan mencatat waktu server.
3. **Rapor.** Laporan tampil setelah dua pemeriksa berbeda orang menyetujuinya. Pemegang izin punya 14 hari menyanggah, dan sanggahan tampil berdampingan dengan temuan.
4. **Eskalasi.** Ringkasan kuartal (PDF dan CSV) dikirim ke pengawas, dinas, dan DPRD.

## Integrasi IoT

```
Simpul sensor ──LoRa──> Gateway (satu per konsesi) ──MQTT──> Jembatan ──HTTPS──> API BARA ──> Basis data
 (muka air, kelembapan,     menyimpan data bila                  POST /api/iot/readings        tertaut ke konsesi
  suhu, PM2,5)               internet putus                      header x-api-key
```

| Tahap | Rincian |
|---|---|
| Simpul sensor | Tenaga surya, kirim tiap 10 menit: `tmat` (muka air tanah, cm, negatif = di bawah permukaan), `lembap`, `suhu`, `pm25`, `baterai`, `rssi` |
| Gateway | LoRaWAN, satu per konsesi (GW-01 sampai GW-03 pada pilot) |
| Jembatan | MQTT ke HTTPS; kunci perangkat pada header `x-api-key` (variabel `IOT_API_KEY`) |
| API | `POST /api/iot/readings`, `GET /api/iot/nodes`, `GET /api/iot/nodes/:id/history`, `GET /api/iot/stream` (SSE) |
| Tampilan | Halaman **Sensor** (langsung), ringkasan sensor di halaman rapor, pembanding di konsol koordinator |

### Dua pemakaian data sensor

1. **Mode keselamatan (F8).** Bila sensor di sebuah konsesi mencatat PM2,5 ≥ 100 µg/m³ atau suhu tanah ≥ 36 °C, tugas relawan di konsesi itu dikunci otomatis dengan pesan "Area ini masih terbakar. Tugas dikunci demi keselamatan."
2. **Pembanding pemeriksa.** Konsol menampilkan sensor terdekat dengan bukti yang ditinjau.

### Batas yang sengaja dipasang

- Data sensor adalah **petunjuk, bukan bukti terverifikasi**. Status verifikasi hanya berubah lewat peninjauan dua pemeriksa.
- Ambang muka air tanah 40 cm mengacu pada PP 57/2016 tentang perubahan PP 71/2014 (perlindungan dan pengelolaan ekosistem gambut). Verifikasi rujukan ini sebelum dipakai di dokumen resmi.
- Kenaikan muka air yang konsisten hanya petunjuk pembasahan kembali; tetap diperiksa lapangan.

### Contoh pengiriman

```bash
curl -X POST https://<layanan>.onrender.com/api/iot/readings \
  -H "x-api-key: $IOT_API_KEY" -H "content-type: application/json" \
  -d '{"device_id":"SN-C02","ts":"2026-11-30T08:10:00+07:00","metrics":{"tmat":-61,"suhu":38.4,"pm25":142}}'
```
