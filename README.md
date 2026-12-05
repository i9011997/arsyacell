# Catatan Servis HP — PWA offline-first

## Isi paket
- Aplikasi web yang dapat dipasang sebagai PWA di Android dan PC.
- Penyimpanan lokal IndexedDB.
- Sinkronisasi antrean saat perangkat kembali online.
- Login Supabase Auth dan profil/peran pengguna.
- Catatan harian, filter bulanan, total bersih (hanya Jasa Bersih), edit, hapus, dan berbagi WhatsApp.

## Persiapan server
1. Buat project di https://supabase.com.
2. Buka SQL Editor dan jalankan seluruh isi `supabase_schema.sql`.
3. Di Authentication > Providers, aktifkan Email.
4. Buat akun melalui Authentication > Users.
5. Salin UUID akun. Tambahkan profil menggunakan contoh SQL di bagian bawah `supabase_schema.sql`. Tetapkan satu akun sebagai `owner`.
6. Ambil Project URL dan anon/public key dari Project Settings > API.

## Menjalankan aplikasi
- Untuk uji lokal, gunakan server web lokal (misalnya `python -m http.server 8000`) dari folder ini. Jangan membuka `index.html` langsung karena Service Worker memerlukan HTTP/HTTPS.
- Untuk pemakaian banyak perangkat, unggah folder ini ke hosting HTTPS statis (misalnya Netlify, Vercel, atau hosting sendiri).
- Buka alamat HTTPS pada PC dan Android, masukkan URL Supabase dan anon key pada setiap perangkat.
- Di Android Chrome pilih menu ⋮ > Tambahkan ke layar utama. Di PC gunakan opsi Install jika tersedia.

## Hak akses
`profiles.role`: `owner`, `admin`, `technician`.
`profiles.permissions`: JSON, misalnya `{"create":true,"edit":true,"delete":false}`.
Buat akun di Supabase Authentication, lalu tambahkan profilnya di tabel `profiles`.
Kunci `service_role` Supabase JANGAN dimasukkan ke aplikasi. Hanya gunakan anon/public key.

## Catatan penting / batas MVP
- Login pertama memerlukan internet. Sesi yang tersimpan dapat digunakan kembali selama sesi masih berlaku; aplikasi belum menyediakan login offline baru.
- Perangkat menyimpan catatan lokal. Sinkronisasi mengirim antrean saat online.
- Konflik edit bersamaan saat offline belum memiliki layar rekonsiliasi; versi dengan `updated_at` terbaru akan dipakai. Untuk penggunaan operasional penting, perlu ditambah audit log dan mekanisme konflik.
- Hak akses harus diuji sebelum digunakan untuk data pelanggan sungguhan. Kebijakan baca saat ini mengizinkan pengguna yang sudah login melihat semua catatan; sesuaikan jika teknisi hanya boleh melihat catatannya sendiri.
- Pengaturan akun dilakukan di Supabase Dashboard pada versi awal, bukan dari tombol aplikasi.
- Backup tambahan: ekspor database Supabase secara berkala. Backup lokal perangkat bukan pengganti backup server.

\n## Manajemen akun di aplikasi (versi 2)\n1. Jalankan `supabase_schema.sql` pada SQL Editor project.\n2. Deploy Edge Function: `supabase functions deploy manage-users` dari folder project yang berisi folder `supabase/functions/manage-users`.\n3. Fungsi memakai secret bawaan project `SUPABASE_URL` dan `SUPABASE_SERVICE_ROLE_KEY`. Jangan pernah menaruh service-role key di browser.\n4. Buat akun pertama melalui Supabase Authentication > Users, lalu masukkan profil `owner` menggunakan contoh SQL di file skema.\n5. Login sebagai owner, buka Pengaturan admin untuk membuat akun admin/teknisi.\n6. Admin biasa hanya dapat membuat, menghapus, dan reset password akun teknisi. Owner dapat mengelola akun admin dan teknisi. Akun owner tidak dapat dihapus dari aplikasi.\n\nCatatan: daftar akun mengambil maksimal 1000 akun pertama. Pengujian keamanan dan sinkronisasi tetap wajib sebelum dipakai untuk data pelanggan sebenarnya.\n