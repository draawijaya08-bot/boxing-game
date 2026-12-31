# Boxing Legends V12

Game tinju 3D untuk browser di laptop dan HP. Tersedia 16 petinju, 32 video intro, pertandingan melawan komputer dan mode 1v1 melalui PeerJS.

## Main lokal

Gunakan Node.js 24 dan npm. Jalankan perintah berikut dari direktori utama proyek.

```sh
npm ci
npm run build
python3 -m http.server 8080 --directory dist
```

Buka [localhost](http://localhost:8080). Folder `dist/` sudah berisi versi siap main, jadi untuk mencoba langsung cukup jalankan perintah server. Gunakan Bash untuk proses build. Di Windows, gunakan Git Bash atau WSL.

## Kontrol

| Tombol | Aksi |
| --- | --- |
| A / D | Bergerak |
| W | Jab |
| Q | Cross |
| E | Hook |
| R | Uppercut |
| S | Blok |
| Shift | Menghindar |
| Esc | Jeda saat melawan komputer |

Di HP, gunakan orientasi lanskap, joystick dan tombol sentuh. Untuk menonton animasi petinju, buka **Fighters**, pilih petinju, lalu tekan **Tonton intro**.

## Pengembangan

- `npm test` menjalankan pengujian aturan pertandingan, kontrol dan urutan intro.
- `npm run build` juga menguji waktu simulasi dan pose, lalu membangun modul WebAssembly dan bundel JavaScript.
- `assets/` berisi tekstur dan gambar sumber. Video intro yang sudah dirender tersedia di `dist/intros/`. Build standar menggunakan video yang sudah ada.
- Untuk merender ulang semua intro, pasang FFmpeg dengan libx264 dan jalankan `bash film.sh prepare` lalu `seq 0 31 | xargs -n1 bash film.sh` setelah build.

Lisensi dependensi tercantum di `dist/licenses.txt`. Hak atas musik dan aset pihak ketiga tetap pada pemilik masing-masing.
