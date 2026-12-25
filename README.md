# ddnusa OpenWrt

Image OpenWrt custom untuk perangkat ddnusa (STB ZTE B860H, S905X) — dibangun
dengan **ImageBuilder resmi OpenWrt** di GitHub Actions (runner x86_64).

## Isi image

- OpenWrt **24.10.8** target `armsr/armv8`, profile `generic`
- Paket tambahan: `luci-ssl`, `luci-theme-material`, `tailscale`, `htop`, `nano`, `curl`, `jq`
- **Panel ddnusa** di `/` (halaman depan, mobile-first) — status router, RAM, suhu,
  penyimpanan, umur eMMC, WAN, Tailscale/OpenClash; daftar perangkat lewat login admin
- **Halaman login** `/panel/login.html` (gaya glassmorphism: gradient biru→mint, kartu kaca,
  ikon field, Ingat saya, Lupa kata sandi?, tombol LOGIN) — sesi via `/ubus`
- LuCI tetap ada di `/cgi-bin/luci/` (tema Material), ditambah menu **ddnusa** di sidebar
- Branding: `/etc/banner`, `/etc/openwrt_release` (`ddnusa OpenWrt 24.10.8 ...`), logo ddnusa
- Hostname bawaan `ddnusa-wrt`, zona waktu `Asia/Jakarta`
- **IP LAN bawaan `192.168.77.1/24`** (bukan 192.168.1.1 — terlalu umum)

## Cara build

Tab **Actions** → **Build ddnusa OpenWrt** → **Run workflow**.

| Input | Arti | Bawaan |
|---|---|---|
| `owrt_version` | versi rilis OpenWrt | `24.10.8` |
| `target` | target/subtarget | `armsr/armv8` |
| `profile` | profile target | `generic` |
| `packages` | paket tambahan | `luci-ssl luci-theme-material tailscale htop nano curl jq` |
| `image_name` | akhiran nama file | `ddnusa` |
| `rootfs_size` | ukuran rootfs (MB, opsional) | kosong |

Hasil: `ddnusa-openwrt-24.10.8-armsr-armv8-generic-ext4-combined-efi.img.gz`
(+ squashfs, rootfs, manifest, sha256sums) di bagian **Artifacts**.

## Struktur

```
files/                      # disalin ke rootfs saat build (FILES=)
  etc/banner
  etc/openwrt_release       # DISTRIB_DESCRIPTION = ddnusa OpenWrt ...
  etc/config/network        # LAN 192.168.77.1
  etc/config/system         # hostname ddnusa-wrt, WIB
  etc/uci-defaults/99-ddnusa-defaults
  usr/share/luci/menu.d/ddnusa-panel.json
  www/index.html            # panel ddnusa
  www/panel/{app.js,style.css,login.html,logo.png}
  www/cgi-bin/ddnusa-status # JSON status publik (tanpa data klien)
  www/luci-static/resources/view/ddnusa/panel.js
```

## Catatan

- Panel publik hanya menampilkan status agregat (uptime, load, RAM, suhu, eMMC,
  WAN, layanan). **Daftar perangkat (nama/IP/MAC) hanya muncul setelah login admin**
  lewat `/ubus` (sesi LuCI), jadi tidak bocor tanpa autentikasi.
- ImageBuilder 24.10.8 punya bug upstream (`include/rootfs.mk` menghasilkan
  `then ;` saat `IB=1`); workflow mem-patch otomatis sebelum build.
- Paket di luar feed resmi (mis. `luci-app-openclash`) akan dilewati dengan
  peringatan, bukan menggagalkan build.
- Menulis image ke eMMC B860H butuh langkah Amlogic (u-boot) tersendiri —
  image ini tipe `armsr/armv8` generic, sama seperti yang berjalan sekarang.
