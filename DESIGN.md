# DESIGN.md: BARA

Referensi rasa (bukan salinan): kerapian tabel dan angka tabular ala Stripe, ketenangan dokumentasi teknis modern ala Linear, ruang napas terbitan editorial.

## Warna (PRD bagian 8)
| Token | Nilai | Pemakaian |
|---|---|---|
| paper | #FBFAF7 | latar halaman |
| surface | #FFFFFF | kartu, tabel |
| surface-2 | #F4F3EE | panel samping, bilah alat |
| ink / ink-2 | #14213D / #475569 | teks utama / sekunder |
| line | #E5E1D8 | garis |
| teal-700 | #0F766E | aksi utama, status pulih |
| ember-600 / 700 | #EA580C / #B93C07 | titik api (grafis) / teks penekanan |
| amber-300 | #FACC15 | header tabel |
| violet-700 | #6D28D9 | diperselisihkan |
| slate-900 | #1E293B | footer, panel gelap |

Aturan: satu aksen dominan per layar; status = ikon + teks; semua teks >= 4,5:1 (ember teks memakai 700).

## Tipografi
Judul Source Serif 4 (600), UI Inter (400/500/600), angka tabular. Skala 12, 14, 16, 20, 28, 40.

## Bentuk dan gerak
Grid 8 px, kontainer 1200 px, radius 8 (kartu) dan 6 (kontrol), garis 1 px, bayangan hanya pada elemen melayang. Gerak 150 sampai 200 ms ease-out, hormati reduced-motion, tanpa animasi dekoratif pada data.

## Komponen
Lencana status (4 varian), tabel bukti (header kuning, baris 56 px), peta SVG dengan padanan tabel, garis waktu, panel sanggahan dua kolom, kartu tugas, banner keselamatan, antrean luring.
