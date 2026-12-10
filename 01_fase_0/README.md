# 01_fase_0 — Website Penjelasan Studi Pendahuluan (Fase 0, TKT 4)

Halaman web statis interaktif yang membedah seluruh komponen pada diagram **FASE 0 (SUDAH DILAKSANAKAN: STUDI PENDAHULUAN TKT 4, 2026)** dari proposal Penelitian Terapan BIMA 2027–2028 (*Digital Twin Logistik Pangan Multi-Komoditas Berbasis Spatio-Temporal Graph Neural Network Jawa Barat*).

## Struktur Berkas

- `index.html` — Struktur semantik utama berbahasa Indonesia.
- `styles.css` — Gaya desain responsif (Vanilla CSS) selaras dengan palet diagram resmi BIMA 2027.
- `data.js` — Data empiris terverifikasi dari repositori riset `BIMA-2027-PT` (`02_processed_data`, `03_experiments_phase1`, `04_experiments_stage1b_q1`, `08_digital_twin_tkt4`).
- `app.js` — Pengendali interaktif (bedah diagram, peta koridor logistik OSM Jawa Barat, katalog 17 CSV, grafik *refutation*, penjelajah *benchmark* 3 jalur `9.159` titik uji, serta penemuan otomatis rezim komoditas).

## Cara Menjalankan

Karena seluruh data sudah tertanam pada `data.js` tanpa ketergantungan `fetch` ke berkas eksternal, situs dapat dibuka langsung dengan:
1. Membuka `index.html` di peramban modern apa pun, atau
2. Mengaktifkan **GitHub Pages** pada repositori ini, atau menjalankan server lokal:
   ```bash
   python3 -m http.server 8080
   ```
   lalu mengunjungi `/01_fase_0/`.

## Ringkasan Konten Terverifikasi

1. **Integrasi Data 2020–2026 (`17 CSV Tervalidasi`)**: 5.957 desa CHIRPS v3 + DEM 30m (482.517 baris desa-bulan), 28.536 ruas jalan OSM Jawa Barat (6.442 simpul, 4.142 titik logistik), serta panel tiga jalur (WFP 9×8, Hortikultura Cabai, dan World Bank RTFP 18 pasar).
2. **Uji Empiris *Refutation***: Paradoks Lumbung (produksi beras/kapita vs kemiskinan $\rho = +0{,}651$; $p = 0{,}0002$), keunggulan waktu tempuh OSM atas Euclidean pada 5/8 komoditas, serta bias suhu reanalisis global terhadap stasiun BMKG hingga $-4{,}84^\circ\text{C}$.
3. **Benchmark `ALC-PI-STGNN v2.1`**: Validasi kronologis ketat pada `9.159` titik uji (2.760 + 567 + 5.832), rekor MAPE `4,677%` (`OSM-Sharp`), EWS AUROC `0,720` (`h=2`), serta EWS Surge F1 Cabai `0,610` (`h=2`).
