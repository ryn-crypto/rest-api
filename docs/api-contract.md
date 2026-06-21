# API Contract - Wedding Invitation API

Dokumen ini menjelaskan spesifikasi API (API Contract) untuk seluruh endpoint yang tersedia pada backend **Wedding Invitation API**.

*   **Base URL (Lokal)**: `http://localhost:3000`
*   **Content-Type**: `application/json` (kecuali ditentukan lain)

---

## Daftar Endpoint

1.  [GET /api/health](#1-get-apihealth)
2.  [POST /api/message/text](#2-post-apimessagetext)
3.  [POST /api/message/audio](#3-post-apimessageaudio)
4.  [GET /api/messages](#4-get-apimessages)
5.  [PATCH /api/messages/:id/react](#5-patch-apimessagesidreact)

---

### 1. GET `/api/health`
Digunakan untuk mengecek apakah server API berjalan dengan normal.

*   **HTTP Method**: `GET`
*   **URL Path**: `/api/health`
*   **Request Headers**: *(Tidak ada)*
*   **Request Body**: *(Tidak ada)*

#### Response (`200 OK`)
```json
{
  "success": true,
  "status": "ok"
}
```

---

### 2. POST `/api/message/text`
Digunakan untuk mengirimkan pesan ucapan berupa teks baru dari tamu undangan. Pesan ini akan melewati moderasi otomatis oleh AI sebelum disimpan.

*   **HTTP Method**: `POST`
*   **URL Path**: `/api/message/text`
*   **Request Headers**:
    *   `Content-Type: application/json`
*   **Request Body**:
    *   `guestId` (string, wajib): ID unik tamu undangan (panjang 1-120 karakter).
    *   `name` (string, wajib): Nama tamu undangan (panjang 1-120 karakter).
    *   `message` (string, wajib): Isi ucapan selamat/doa (panjang 2-1000 karakter).

#### Contoh Request Body
```json
{
  "guestId": "guest-uuid-12345",
  "name": "Ahmad & Fatimah",
  "message": "Selamat menempuh hidup baru! Semoga menjadi keluarga sakinah, mawaddah, warahmah."
}
```

#### Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "e8d6411d-ea65-4f36-a36c-947598cfa3b1", // UUID dari Supabase
    "category": "prayer", // Ditentukan otomatis oleh AI (prayer, congratulation, support, humor, neutral, other)
    "allowed": true // Status lolos moderasi AI
  }
}
```

#### Response Error (`400 Bad Request` - Validasi Gagal)
```json
{
  "success": false,
  "message": "Validation failed.",
  "code": "VALIDATION_ERROR"
}
```

---

### 3. POST `/api/message/audio`
Digunakan untuk mengirimkan pesan ucapan berupa audio yang transkripsinya sudah dilakukan di sisi klien. Pesan ini akan melewati moderasi otomatis oleh AI sebelum disimpan.

*   **HTTP Method**: `POST`
*   **URL Path**: `/api/message/audio`
*   **Request Headers**:
    *   `Content-Type: application/json`
*   **Request Body**:
    *   `guestId` (string, wajib): ID unik tamu undangan (panjang 1-120 karakter).
    *   `name` (string, wajib): Nama tamu undangan (panjang 1-120 karakter).
    *   `message` (string, wajib): Teks hasil transkripsi audio (panjang 2-1000 karakter).
    *   `audioUrl` (string, wajib): URL file audio yang sudah diunggah di Supabase Storage (harus berformat URL yang valid).

#### Contoh Request Body
```json
{
  "guestId": "guest-uuid-12345",
  "name": "Budi Santoso",
  "message": "Selamat ya bro, lancar terus seluruh acaranya hari ini!",
  "audioUrl": "https://aozzejvqtciyenkqrfku.supabase.co/storage/v1/object/public/guest-audios/budi-ucapan.wav"
}
```

#### Response (`201 Created`)
```json
{
  "success": true,
  "data": {
    "id": "e8d6411d-ea65-4f36-a36c-947598cfa3b1", // UUID dari Supabase
    "category": "support", // Ditentukan otomatis oleh AI (prayer, congratulation, support, humor, neutral, other)
    "allowed": true // Status lolos moderasi AI
  }
}
```

#### Response Error (`400 Bad Request` - Validasi Gagal)
```json
{
  "success": false,
  "message": "Validation failed.",
  "code": "VALIDATION_ERROR"
}
```

---

### 4. GET `/api/messages`
Mengambil seluruh daftar ucapan tamu pernikahan yang aman dan telah disetujui (`allowed = true`), diurutkan dari yang terbaru.

*   **HTTP Method**: `GET`
*   **URL Path**: `/api/messages`
*   **Request Headers**: *(Tidak ada)*
*   **Request Body**: *(Tidak ada)*

#### Response (`200 OK`)
```json
{
  "success": true,
  "data": [
    {
      "id": "e8d6411d-ea65-4f36-a36c-947598cfa3b1",
      "type": "text",
      "name": "Ahmad & Fatimah",
      "cleanMessage": "Selamat menempuh hidup baru! Semoga menjadi keluarga sakinah, mawaddah, warahmah.",
      "audioUrl": null,
      "category": "prayer",
      "reactions": {
        "love": 0,
        "pray": 0,
        "celebrate": 0
      },
      "reply": "Aamiin Yaa Rabbal 'Aalamiin. Terima kasih banyak atas doa tulusnya ya!"
    }
  ]
}
```

---

### 5. PATCH `/api/messages/:id/react`
Digunakan untuk menambahkan reaksi emotikon (seperti *love*, *pray*, atau *celebrate*) pada suatu ucapan tamu.

*   **HTTP Method**: `PATCH`
*   **URL Path**: `/api/messages/:id/react`
    *   `:id` (path parameter, wajib): ID ucapan tamu (UUID).
*   **Request Headers**:
    *   `Content-Type: application/json`
*   **Request Body**:
    *   `reaction` (string, wajib): Jenis reaksi yang ingin ditambahkan. Hanya bernilai `"love"`, `"pray"`, atau `"celebrate"`.

#### Contoh Request Body
```json
{
  "reaction": "love"
}
```

#### Response (`200 OK`)
```json
{
  "success": true,
  "data": {
    "id": "e8d6411d-ea65-4f36-a36c-947598cfa3b1",
    "reactions": {
      "love": 1, // Nilai love bertambah 1
      "pray": 0,
      "celebrate": 0
    }
  }
}
```

#### Response Error (`400 Bad Request` - Reaksi Tidak Valid)
```json
{
  "success": false,
  "message": "Invalid reaction type. Must be 'love', 'pray', or 'celebrate'.",
  "code": "VALIDATION_ERROR"
}
```

#### Response Error (`404 Not Found` - Ucapan Tidak Ditemukan)
```json
{
  "success": false,
  "message": "Message not found.",
  "code": "MESSAGE_NOT_FOUND"
}
```
