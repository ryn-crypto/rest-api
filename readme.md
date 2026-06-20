# Wedding API - Backend Architecture & Requirement

## Overview

Wedding API merupakan backend service yang bertugas sebagai perantara antara **React Client**, **AI Service**, dan **Firebase**.

Backend ini **bukan sebagai database utama**, melainkan sebagai lapisan business logic yang bertanggung jawab terhadap seluruh proses pengiriman ucapan tamu sebelum data disimpan ke Firebase.

Dengan pendekatan ini, seluruh proses yang bersifat sensitif seperti validasi, sanitasi, AI processing, dan akses Firebase dilakukan di server sehingga lebih aman dan mudah dikembangkan.

---

# System Architecture

```text
React Client
      │
      │
      ▼
Express REST API
      │
      ├── Request Validation
      ├── Input Sanitization
      ├── AI Processing
      ├── Firebase Service
      │
      ▼
Firebase
```

---

# Project Scope (MVP)

Versi pertama backend hanya berfokus pada fitur **Guest Message**.

Fitur yang termasuk dalam MVP:

- Health Check Endpoint
- Submit Text Message
- Submit Audio Message (endpoint & handler only)
- Request Validation
- Input Sanitization
- AI Processing
- Firebase Integration
- Standard Error Handling

Fitur yang **belum** termasuk dalam MVP:

- Authentication
- Admin Dashboard
- Queue System
- Rate Limiter
- Redis
- Background Worker
- Scheduler
- Monitoring
- Unit Test
- Audio Processing
- Speech-to-Text
- Deployment Pipeline

---

# API Endpoint

## Health Check

Digunakan untuk memastikan service berjalan dengan baik.

```
GET /api/health
```

---

## Submit Text Message

Endpoint utama untuk mengirim ucapan tamu dalam bentuk teks.

```
POST /api/message/text
```

Request Body

```json
{
  "guestId": "guest-id",
  "name": "Ryan",
  "message": "Selamat ya semoga langgeng."
}
```

---

## Submit Audio Message

Endpoint untuk menerima ucapan dalam bentuk audio.

```
POST /api/message/audio
```

Business logic audio belum diimplementasikan pada MVP.

Endpoint dan handler tetap disiapkan agar struktur project siap dikembangkan pada tahap berikutnya.

---

# Request Flow

Seluruh request text akan melalui proses berikut.

```text
React Client

        │

        ▼

Request Validation

        │

        ▼

Input Sanitization

        │

        ▼

AI Processing

        │

        ▼

Firebase

        │

        ▼

API Response
```

---

# Request Validation

Backend bertanggung jawab memastikan request valid sebelum diproses.

Validasi minimum:

- Body request tersedia
- guestId wajib diisi
- name wajib diisi
- message wajib diisi
- Panjang karakter sesuai batas minimum
- Panjang karakter sesuai batas maksimum

Apabila validasi gagal maka backend mengembalikan:

```
HTTP 400 Bad Request
```

Proses AI tidak akan dijalankan apabila request tidak valid.

---

# Input Sanitization

Setelah validasi berhasil, backend akan melakukan sanitasi input.

Tujuan sanitasi adalah membersihkan data tanpa mengubah makna pesan.

Contoh sanitasi:

- Menghapus whitespace berlebih
- Menghapus newline berlebih
- Membersihkan karakter yang tidak diperlukan
- Membersihkan HTML sederhana
- Normalisasi format teks

Sanitasi bukan bertujuan memperbaiki grammar ataupun isi pesan.

---

# AI Processing

Backend hanya melakukan **satu kali request** ke AI.

AI bertanggung jawab melakukan beberapa proses sekaligus agar lebih hemat token dan mengurangi latency.

AI akan melakukan:

- Moderasi pesan
- Perbaikan typo ringan
- Normalisasi tanda baca
- Menentukan kategori pesan

AI akan mengembalikan struktur JSON seperti berikut.

```json
{
  "allowed": true,
  "category": "prayer",
  "cleanMessage": "Selamat ya, semoga langgeng dan selalu bahagia.",
  "reason": ""
}
```

Keterangan field:

| Field        | Deskripsi                                        |
| ------------ | ------------------------------------------------ |
| allowed      | Menentukan apakah pesan layak ditampilkan        |
| category     | Kategori hasil klasifikasi AI                    |
| cleanMessage | Pesan yang telah diperbaiki tanpa mengubah makna |
| reason       | Alasan apabila pesan ditolak                     |

---

# Message Category

Selain melakukan moderasi, AI juga mengklasifikasikan isi pesan.

Kategori ini digunakan oleh React Client untuk memilih balasan otomatis yang sesuai tanpa perlu melakukan analisis ulang.

Kategori awal yang akan digunakan adalah:

| Category       | Deskripsi                                     |
| -------------- | --------------------------------------------- |
| congratulation | Ucapan selamat atas pernikahan                |
| prayer         | Doa dan harapan baik                          |
| support        | Dukungan, motivasi, atau semangat             |
| humor          | Candaan atau ucapan santai                    |
| neutral        | Ucapan umum yang tidak termasuk kategori lain |
| other          | Pesan yang tidak dapat diklasifikasikan       |

Contoh:

| Guest Message                                | Category       |
| -------------------------------------------- | -------------- |
| Selamat ya semoga langgeng                   | congratulation |
| Semoga menjadi keluarga sakinah              | prayer         |
| Akhirnya nikah juga wkwkwk                   | humor          |
| Semoga selalu kuat menghadapi kehidupan baru | support        |
| Happy Wedding                                | neutral        |

Kategori ini menjadi dasar untuk mengambil template balasan otomatis yang telah disiapkan oleh aplikasi.

Dengan demikian React hanya perlu melakukan mapping:

```text
Category

↓

Template Reply

↓

Random Response
```

Tanpa perlu melakukan request AI kedua.

---

# Firebase Storage

Backend menyimpan hasil akhir ke Firebase.

Disarankan menyimpan dua versi pesan.

## Original Message

Pesan asli yang dikirim oleh tamu.

Contoh:

```
selamat ya smoga langeng
```

---

## Clean Message

Pesan hasil normalisasi AI.

Contoh:

```
Selamat ya, semoga langgeng.
```

Menyimpan kedua versi memungkinkan evaluasi kualitas AI di masa mendatang tanpa kehilangan data asli.

---

# API Response

Semua endpoint menggunakan format response yang konsisten.

Success

```json
{
  "success": true
}
```

Error

```json
{
  "success": false,
  "message": "Validation failed.",
  "code": "VALIDATION_ERROR"
}
```

Frontend hanya menerima informasi yang aman untuk ditampilkan kepada pengguna.

---

# Error Handling

Seluruh exception akan ditangani oleh Global Error Middleware.

Backend tidak akan mengirimkan informasi sensitif seperti:

- Stack Trace
- Internal Server Error Detail
- Firebase Exception
- AI Provider Exception
- Credential

Seluruh error akan dikonversi menjadi response yang aman dan konsisten.

---

# Environment Variable

Konfigurasi sensitif disimpan menggunakan Environment Variable.

Contoh:

```
PORT=

OPENAI_API_KEY=

FIREBASE_PROJECT_ID=

FIREBASE_CLIENT_EMAIL=

FIREBASE_PRIVATE_KEY=
```

Tidak ada credential yang disimpan di dalam source code.

---

# Logging

Pada tahap MVP logging dibuat sesederhana mungkin.

Logging digunakan untuk membantu proses debugging selama development.

Belum menggunakan logging framework khusus.

Implementasi dapat ditingkatkan pada fase berikutnya apabila diperlukan.

---

# Security

Backend tetap menerapkan beberapa lapisan keamanan dasar.

Minimal:

- CORS Configuration
- Origin Validation
- Referer Validation (optional)

Implementasi autentikasi antar React Client dan Express API akan dibahas pada tahap berikutnya.

---

# Architecture Principle

Project menggunakan prinsip **Single Responsibility per Layer**.

Setiap layer hanya memiliki satu tanggung jawab utama.

## Route

- Mendefinisikan endpoint API
- Meneruskan request ke controller

Tidak berisi business logic.

---

## Controller

- Menerima request
- Memanggil service
- Mengembalikan response HTTP

Controller tidak melakukan proses bisnis.

---

## Service

Seluruh business logic berada di service.

Contohnya:

- AI Processing
- Firebase Communication
- Message Processing
- Audio Processing (future)

Service tidak mengetahui detail HTTP Request maupun Response.

---

## Utility

Berisi fungsi umum yang dapat digunakan kembali.

Contoh:

- Sanitization
- Helper
- Formatter
- Validator

---

## Config

Berisi seluruh konfigurasi aplikasi.

Contoh:

- Environment Variable
- Firebase Initialization
- AI Configuration

---

# Future Development

Fitur berikut direncanakan untuk fase berikutnya.

- Audio Processing
- Speech-to-Text
- AI Audio Analysis
- Authentication
- Rate Limiter
- Queue System
- Monitoring
- Deployment Pipeline
- Unit Test
- Integration Test

Dokumen ini menjadi dasar implementasi backend dan dapat berkembang mengikuti kebutuhan aplikasi di masa mendatang.
