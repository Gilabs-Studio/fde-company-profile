# Panduan Operasional & Runbook (GiLabs Portal)

Dokumen ini mendefinisikan prosedur standar operasional (*Standard Operating Procedures / SOP*) untuk deployment, rollback, pemeliharaan database, penanganan kegagalan (*troubleshooting*), dan tata kelola kredensial pada portal `app.gilabs.id`.

---

## 1. Prosedur Deployment Produksi

### 1.1 Deployment Standar (Zero Downtime / Rolling)
Semua layanan produksi dikelola menggunakan Docker Compose (`docker-compose.prod.yml`).

1. **Pull Kode Terbaru:**
   ```bash
   git checkout main
   git pull origin main
   ```

2. **Periksa Variabel Lingkungan:**
   Pastikan berkas `.env` telah disesuaikan dengan kredensial produksi yang valid.

3. **Build & Jalankan Container:**
   ```bash
   docker compose -f docker-compose.prod.yml build
   docker compose -f docker-compose.prod.yml up -d --remove-orphans
   ```

4. **Verifikasi Kesehatan Layanan:**
   ```bash
   # Periksa status seluruh container
   docker compose -f docker-compose.prod.yml ps

   # Periksa endpoint kesehatan API
   curl -fsS http://localhost/api/v1/health
   curl -fsS http://localhost/api/v1/ready
   ```

Layanan `api` dilengkapi entrypoint (`deploy/entrypoint-api.sh`) yang secara otomatis menjalankan migrasi database (`/app/server migrate`) sebelum meluncurkan server biner. Container `web` (Caddy) hanya akan mulai melayani trafik setelah container `api` dinyatakan `healthy`.

---

## 2. Prosedur Rollback

Jika terjadi kegagalan atau bug kritis setelah deployment:

1. **Rollback Kode ke Git Tag / Commit Terakhir yang Stabil:**
   ```bash
   git checkout <previous-stable-tag-or-commit-sha>
   ```

2. **Rebuild & Jalankan Kembali:**
   ```bash
   docker compose -f docker-compose.prod.yml up -d --build
   ```

3. **Catatan Migrasi Skema:**
   Karena migrasi database menerapkan prinsip *backward-compatible* (penambahan kolom yang aman / nullable), rollback biner tidak serta-merta merusak integritas tabel yang ada. Jika migrasi tertentu perlu dibatalkan secara manual, jalankan prosedur `down` via CLI goose pada tabel terkait (lihat bagian 3).

4. **Verifikasi Ulang:**
   ```bash
   curl -fsS http://localhost/api/v1/ready
   ```

---

## 3. Tata Kelola Migrasi Database

GiLabs Portal menggunakan **Goose** dengan isolasi tabel migrasi independen per modul (`goose_core`, `goose_backlog`, `goose_delivery`, `goose_billing`). Dilarang keras memakai AutoMigrate.

### 3.1 Status & Eksekusi Migrasi
Untuk menjalankan migrasi di lingkungan biner lokal atau container:
```bash
# Menjalankan seluruh migrasi yang belum teraplikasi
./bin/server migrate --database-url="postgres://user:pass@host:5432/dbname?sslmode=disable"

# Atau via Docker container yang sedang berjalan
docker compose -f docker-compose.prod.yml exec api /app/server migrate
```

### 3.2 Menambahkan Migrasi Baru
1. Letakkan berkas SQL migrasi di folder modul: `apps/api/internal/modules/<modul>/migrations/XXXXX_nama_migrasi.sql` atau `apps/api/internal/core/<domain>/migrations/`.
2. Format nama: angka 5 digit berurutan, contoh `00002_add_field_xyz.sql`.
3. Selalu sertakan blok `-- +goose Up` dan `-- +goose Down`.

---

## 4. Prosedur Backup & Restore Terjadwal

### 4.1 Backup Otomatis
Skrip `scripts/backup.sh` membuat dump biner (`pg_dump -Fc`), menghitung hash SHA256 checksum, dan secara otomatis membersihkan backup yang berusia lebih dari 7 hari.

**Menjalankan Backup Manual:**
```bash
export DATABASE_URL="postgres://user:password@localhost:5432/dbname?sslmode=disable"
export BACKUP_DIR="/var/backups/gilabs"
bash scripts/backup.sh
```

**Jadwal Cron Rekomendasi (Setiap Hari Pukul 02:00 WIB):**
```cron
0 2 * * * DATABASE_URL="postgres://gilabs:secret@localhost:5432/gilabs_prod?sslmode=disable" /opt/gilabs/scripts/backup.sh >> /var/log/gilabs_backup.log 2>&1
```

### 4.2 Prosedur Restore Database
Skrip `scripts/restore.sh` memverifikasi checksum SHA256 sebelum merestorasi dump ke PostgreSQL menggunakan `pg_restore --clean --if-exists`.

**Menjalankan Restore:**
```bash
export DATABASE_URL="postgres://user:password@localhost:5432/dbname?sslmode=disable"
bash scripts/restore.sh /var/backups/gilabs/gilabs_backup_YYYYMMDD_HHMMSS.dump
```

**Pengujian Rutin Otomatis:**
Jalankan pengujian integritas tabel dan baris secara periodik:
```bash
node scripts/test-backup-restore.mjs
```

---

## 5. Prosedur Rotasi Secret & Kredensial

### 5.1 Rotasi `SESSION_SECRET`
Cookie sesi ditandatangani menggunakan `SESSION_SECRET`.
1. Siapkan string acak kriptografis baru minimal 32 karakter:
   ```bash
   openssl rand -hex 32
   ```
2. Perbarui nilai `SESSION_SECRET` di berkas `.env`.
3. Restart container API:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --no-deps api
   ```
4. *Dampak:* Sesi pengguna yang sedang aktif akan otomatis terinvalidasi; pengguna akan diarahkan ke halaman login dengan return URL tersimpan secara aman.

### 5.2 Rotasi Password Database PostgreSQL
1. Masuk ke console psql database:
   ```bash
   docker compose -f docker-compose.prod.yml exec postgres psql -U gilabs -d gilabs_prod
   ```
2. Ubah password pengguna database:
   ```sql
   ALTER USER gilabs WITH PASSWORD 'password_baru_yang_kuat';
   ```
3. Perbarui nilai `POSTGRES_PASSWORD` pada berkas `.env`.
4. Muat ulang container API dan Postgres:
   ```bash
   docker compose -f docker-compose.prod.yml up -d
   ```

### 5.3 Rotasi Kredensial SMTP / Layanan Email
1. Perbarui variabel `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` di berkas `.env`.
2. Restart container API:
   ```bash
   docker compose -f docker-compose.prod.yml up -d --no-deps api
   ```
3. Uji pengiriman email menggunakan alur lupa password di `http://localhost/forgot-password`.

---

## 6. Pembuatan Akun Staf Darurat via CLI

Jika akses konsol staf terkunci atau akun staf baru perlu dibuat secara manual di luar antarmuka web, gunakan utilitas CLI `create-staff`:

```bash
# Melalui container produksi
docker compose -f docker-compose.prod.yml exec -T api /app/server create-staff \
  --email="emergency.admin@gilabs.id" \
  --name="Emergency Admin"

# Sistem akan meminta input password secara interaktif atau via pipeline:
echo "StrongStaffPassword123!" | docker compose -f docker-compose.prod.yml exec -T api /app/server create-staff \
  --email="emergency.admin@gilabs.id" \
  --name="Emergency Admin"
```

Password secara otomatis dienkripsi menggunakan Argon2id dan disimpan ke tabel `core_users` dengan peran `staff_admin`.

---

## 7. Troubleshooting & Checklist Penanganan Insiden

### 7.1 Memeriksa Log Layanan
```bash
# Log seluruh stack secara realtime
docker compose -f docker-compose.prod.yml logs -f

# Log spesifik API Backend
docker compose -f docker-compose.prod.yml logs -f --tail=100 api

# Log spesifik Web & Caddy Reverse Proxy
docker compose -f docker-compose.prod.yml logs -f --tail=100 web
```

### 7.2 Container Mati atau Status Unhealthy
1. **Periksa status container:**
   ```bash
   docker compose -f docker-compose.prod.yml ps
   ```
2. **Jika container `api` exit dengan status kode 1:**
   * Periksa log container untuk mendeteksi kegagalan migrasi SQL atau kesalahan konfigurasi `DATABASE_URL`.
   * Pastikan database `postgres` telah mencapai status `healthy` sebelum API dinyalakan.
3. **Jika container `web` tidak merespons:**
   * Periksa apakah port 80 pada host telah digunakan oleh proses lain (`lsof -i :80` atau `netstat -tlpn`).
   * Ganti port publik pada `.env` (misal: `PORT=8080`) jika diperlukan.

### 7.3 Koneksi Database Putus / Connection Pool Exhaustion
Gejala: API mengembalikan kode `500` dengan pesan error database connection timeout atau driver pool exhausted.
1. Periksa jumlah koneksi aktif di PostgreSQL:
   ```sql
   SELECT count(*), state FROM pg_stat_activity GROUP BY state;
   ```
2. Periksa limit koneksi maksimum di PostgreSQL:
   ```sql
   SHOW max_connections;
   ```
3. Restart container API untuk me-reset pool koneksi:
   ```bash
   docker compose -f docker-compose.prod.yml restart api
   ```
