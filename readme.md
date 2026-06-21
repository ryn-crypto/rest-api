# Wedding API - Backend Architecture & Requirement

## Overview

Wedding API merupakan backend service yang bertugas sebagai perantara antara **React Client**, **AI Service**, dan **Supabase**.

Backend ini **bukan sebagai database utama**, melainkan sebagai lapisan business logic yang bertanggung jawab terhadap seluruh proses pengiriman ucapan tamu sebelum data disimpan ke Supabase.

Dengan pendekatan ini, seluruh proses yang bersifat sensitif seperti validasi, sanitasi, AI processing, dan akses Supabase dilakukan di server sehingga lebih aman dan mudah dikembangkan.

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
      ├── AI Processing (Google Gemini)
      ├── Supabase Service
      │
      ▼
Supabase
```

---

# Project Scope (MVP)

Versi pertama backend hanya berfokus pada fitur **Guest Message**.

Fitur yang termasuk dalam MVP:

- Health Check Endpoint
- Submit Text Message
- Submit Audio Message (with client-side transcription)
- Request Validation
- Input Sanitization
- AI Processing (Google Gemini - Moderation & Dynamic Reply)
- Supabase Integration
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

Endpoint untuk menerima ucapan dalam bentuk audio (transkripsi dilakukan di sisi klien).

```
POST /api/message/audio
```

Request Body

```json
{
  "guestId": "guest-id",
  "name": "Budi",
  "message": "Selamat ya bro, lancar terus seluruh acaranya hari ini!",
  "audioUrl": "https://aozzejvqtciyenkqrfku.supabase.co/storage/v1/object/public/guest-audios/budi-ucapan.wav"
}
```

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

AI Processing (Moderation & Reply Generation)

        │

        ▼

Supabase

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

---

# AI Processing & Dynamic Reply

Backend hanya melakukan **satu kali request** ke AI (Google Gemini - `gemini-2.5-flash`).

AI bertanggung jawab melakukan beberapa proses sekaligus agar lebih hemat token dan mengurangi latency.

AI akan melakukan:

- Moderasi pesan (memblokir kata kasar/vulgar, meloloskan kata gaul ringan)
- Censor kata gaul ringan (misal `njir` -> `nj*r`)
- Menentukan kategori pesan
- **Membuat balasan kustom dinamis** dari sudut pandang pengantin yang ramah, hangat, dan spesifik menanggapi ucapan tamu.

AI akan mengembalikan struktur JSON seperti berikut.

```json
{
  "allowed": true,
  "category": "prayer",
  "cleanMessage": "Selamat ya, semoga langgeng dan selalu bahagia.",
  "reason": "",
  "reply": "Aamiin Yaa Rabbal 'Aalamiin. Terima kasih banyak atas doanya yang sangat berarti bagi kami!"
}
```

Keterangan field:

| Field        | Deskripsi                                                        |
| ------------ | ---------------------------------------------------------------- |
| allowed      | Menentukan apakah pesan layak ditampilkan                        |
| category     | Kategori hasil klasifikasi AI                                    |
| cleanMessage | Pesan yang telah diperbaiki/disensor tanpa mengubah makna        |
| reason       | Alasan apabila pesan ditolak (allowed: false)                     |
| reply        | Pesan balasan personal dari pengantin yang dihasilkan oleh AI    |

---

# Message Category

Selain melakukan moderasi, AI juga mengklasifikasikan isi pesan.

Kategori awal yang digunakan adalah:

| Category       | Deskripsi                                     |
| -------------- | --------------------------------------------- |
| congratulation | Ucapan selamat atas pernikahan                |
| prayer         | Doa dan harapan baik                          |
| support        | Dukungan, motivasi, atau semangat             |
| humor          | Candaan atau ucapan santai                    |
| neutral        | Ucapan umum yang tidak termasuk kategori lain |
| other          | Pesan yang tidak dapat diklasifikasikan       |

---

# Database Storage (Supabase)

Backend menyimpan hasil akhir ke tabel `guest_messages` di Supabase.

Data yang disimpan meliputi:
- `guest_id`: ID unik tamu
- `name`: Nama tamu
- `original_message`: Pesan asli tamu
- `clean_message`: Pesan hasil sensor/moderasi AI
- `category`: Kategori pesan
- `allowed`: Status moderasi
- `reason`: Alasan penolakan (jika ditolak)
- `reply`: Balasan dinamis dari AI
- `reactions`: Jumlah reaksi (*love*, *pray*, *celebrate*)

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

---

# Error Handling

Seluruh exception akan ditangani oleh Global Error Middleware.

Backend tidak akan mengirimkan informasi sensitif seperti:

- Stack Trace
- Internal Server Error Detail
- Supabase/Database Exception
- AI Provider Exception
- Credential

---

# Environment Variable

Konfigurasi sensitif disimpan menggunakan Environment Variable.

Contoh (lihat `.env.example`):

```
PORT=3000
CORS_ORIGIN=http://localhost:5173

GEMINI_API_KEY=
GEMINI_MODEL=gemini-2.5-flash

SUPABASE_URL=
SUPABASE_ANON_KEY=
```

Tidak ada credential yang disimpan di dalam source code.

---

# Security

Backend tetap menerapkan beberapa lapisan keamanan dasar.

Minimal:

- CORS Configuration
- Origin Validation
- Row Level Security (RLS) pada Supabase
