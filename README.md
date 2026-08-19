# WalletChecker - Personal Budget & Expense Tracker

Aplikasi web sederhana untuk tracking pemasukan dan pengeluaran pribadi, dijalankan secara lokal di browser.

## ✨ Fitur

- 📥 **Catat Transaksi** — Tambahkan pemasukan & pengeluaran dengan jumlah, tanggal, dan catatan opsional
- 🏷️ **Kategori Pengeluaran** — Makan, Transport, Belanja, Tagihan, Hiburan, Kesehatan, Lainnya
- 🎯 **Budget Limit** — Set limit per kategori & tampilkan peringatan otomatis jika melebihi limit
- 📊 **Ringkasan Bulanan** — Total pemasukan, total pengeluaran, dan sisa saldo
- 🍩 **Grafik Donut** — Visualisasi pengeluaran per kategori menggunakan Chart.js
- 🗑️ **Riwayat Transaksi** — Lihat dan hapus transaksi kapan saja

## 🛠️ Tech Stack

- **Backend**: Python + Flask
- **Frontend**: HTML / CSS / JavaScript (Vanilla)
- **Charts**: Chart.js (CDN)
- **Storage**: File JSON lokal (tidak butuh database)

## 🚀 Cara Menjalankan

### 1. Clone Repository

```bash
git clone https://github.com/YOUR_USERNAME/WalletChecker.git
cd WalletChecker
```

### 2. Install Dependensi

```bash
pip install -r requirements.txt
```

### 3. Jalankan Server

```bash
python app.py
```

### 4. Buka Browser

Akses di: [http://localhost:5000](http://localhost:5000)

## 📁 Struktur Folder

```
WalletChecker/
├── app.py              # Backend Flask & REST API
├── data.json           # Penyimpanan data lokal (dibuat otomatis, tidak di-track Git)
├── requirements.txt    # Dependensi Python
├── templates/
│   └── index.html      # Halaman utama (dark theme)
└── static/
    ├── css/
    │   └── style.css   # Stylesheet dark mode
    └── js/
        └── app.js      # Logika frontend
```

## 🌙 UI Preview

- Tema gelap modern dengan aksen warna
- 🟢 Hijau untuk Pemasukan
- 🔴 Merah/Oranye untuk Pengeluaran  
- 🟡 Kuning untuk Peringatan Budget

## 📝 Lisensi

MIT License — bebas digunakan untuk keperluan pribadi.
