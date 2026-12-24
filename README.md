# owrt-imagebuilder

Build image OpenWrt custom pakai **ImageBuilder resmi**, dijalankan di GitHub Actions
(runner x86_64 native — cepat, tidak perlu PC Linux x86 di rumah).

## Cara pakai

1. Buka tab **Actions** → **Build OpenWrt Image** → **Run workflow**.
2. Isi parameter:

| Input | Arti | Contoh |
|---|---|---|
| `owrt_version` | versi rilis OpenWrt | `24.10.8` |
| `target` | target/subtarget | `armsr/armv8`, `ramips/mt7621`, `x86/64` |
| `profile` | profile target | `generic` |
| `packages` | paket tambahan | `luci-ssl luci-app-openclash tailscale` |
| `image_name` | akhiran nama file image | `b860h` |
| `rootfs_size` | ukuran partisi rootfs (MB, opsional) | `1024` |

3. Tunggu ±3–6 menit, lalu unduh dari bagian **Artifacts**.
4. File hasil: `*.img.gz` (tulis ke eMMC/SD), `*.itb`, `*.manifest`, `sha256sums`.

## Target B860H (ZTE, S905X)

STB B860H memakai **`armsr/armv8`** profile `generic` — image `.img.gz` yang sama
dengan yang dipakai sekarang (OpenWrt 24.10.8), lalu ditulis ke eMMC lewat
skrip `install-aml.sh` / `finish-emmc-image.sh`.

## Catatan

- Tidak ada build di mesin lokal (semua servernya arm64; ImageBuilder hanya x86_64).
- Paket diambil dari repo resmi OpenWrt saat build, jadi butuh koneksi internet runner.
- `luci-app-openclash` butuh feed tambahan; kalau gagal, hapus dari daftar paket.
