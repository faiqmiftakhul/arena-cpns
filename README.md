# Arena CPNS

Try out SKD CPNS (TWK, TIU, TKP) sesuai KepmenPANRB 674/2026. Spesifikasi lengkap ada di [PRD.md](PRD.md).

Stack: Next.js 16, better-auth (login Google), Drizzle ORM + PostgreSQL, Tailwind CSS 4, Docker Compose + Caddy.

## Pengembangan lokal

Butuh Node.js 24. Tidak perlu Docker: database memakai PostgreSQL tertanam di folder `.localdb/`.

```sh
npm install
cp .env.example .env.local   # lalu ubah sesuai catatan di bawah
npm run db:local             # terminal 1: PostgreSQL di localhost:54329
npm run dev                  # terminal 2: http://localhost:3000
```

Isi `.env.local` untuk lokal:

```
APP_URL=http://localhost:3000
DATABASE_URL=postgres://postgres:postgres@localhost:54329/arena_cpns
AUTH_SECRET=<openssl rand -base64 32>
GOOGLE_CLIENT_ID=...         # OAuth client dengan redirect http://localhost:3000/api/auth/callback/google
GOOGLE_CLIENT_SECRET=...
ADMIN_EMAILS=email-anda@gmail.com
```

Saat server mulai, migrasi database berjalan otomatis dan paket di `SEED_PACKAGES` (bawaan `skd-1,skd-2,skd-3,mini-1`) diimpor dari `content/` bila belum ada.

Perintah lain:

| Perintah | Fungsi |
| --- | --- |
| `npm run content:build -- skd-1 "SKD Paket 1"` | Gabungkan `content/skd-1/{twk,tiu,tkp}.json` menjadi `package.json` dan validasi (110 soal, sebaran sub-materi, bobot TKP) |
| `npm run db:generate` | Buat file migrasi baru di `drizzle/` setelah mengubah `src/db/schema.ts` |
| `npm run typecheck`, `npm run lint` | Pemeriksaan TypeScript dan ESLint |

Format soal dijelaskan di [content/FORMAT.md](content/FORMAT.md).

## Deploy ke VPS

Kode di GitHub, aplikasi jalan di VPS (Ubuntu, 2 core / 2 GB). Rahasia hanya ada di `.env` di VPS.

1. DNS: record A `arenacpns.web.id` dan `www.arenacpns.web.id` → IP VPS.
2. Google Cloud Console → OAuth client (Web application):
   - Authorized JavaScript origin: `https://arenacpns.web.id`
   - Authorized redirect URI: `https://arenacpns.web.id/api/auth/callback/google`
3. Siapkan server (sekali saja):

   ```sh
   sudo apt update && sudo apt upgrade -y
   curl -fsSL https://get.docker.com | sudo sh
   sudo usermod -aG docker ubuntu          # login ulang setelah ini
   sudo fallocate -l 2G /swapfile && sudo chmod 600 /swapfile && sudo mkswap /swapfile && sudo swapon /swapfile
   echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
   sudo ufw allow OpenSSH && sudo ufw allow 80 && sudo ufw allow 443 && sudo ufw --force enable
   ```

4. Ambil kode dan isi konfigurasi:

   ```sh
   sudo mkdir -p /opt/arena-cpns && sudo chown ubuntu: /opt/arena-cpns
   git clone <url-repo> /opt/arena-cpns && cd /opt/arena-cpns
   cp .env.example .env && nano .env      # isi AUTH_SECRET, GOOGLE_*, ADMIN_EMAILS, POSTGRES_PASSWORD
   docker compose up -d --build
   docker compose logs -f app             # tunggu "[startup] migrasi database selesai"
   ```

5. Buka https://arenacpns.web.id, login dengan email admin, lalu isi harga, rekening, dan WhatsApp di **Admin → Pengaturan**.
6. Backup harian: `crontab -e`, tambahkan `0 2 * * * /opt/arena-cpns/deploy/backup.sh`. Hasilnya di `/home/ubuntu/backups` (14 hari); salin juga ke luar VPS.

Pembaruan: `git pull && docker compose up -d --build`.

Batas memori di `docker-compose.yml`: app 768 MB, PostgreSQL 512 MB, Caddy 128 MB.
