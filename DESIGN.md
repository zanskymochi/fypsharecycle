# DESIGN.md: ShareCycle

## Design Read
Reading this as: platform derma dan perkongsian barangan terpakai percuma untuk komuniti Malaysia dalam Bahasa Melayu, mengikut rujukan visual pemilik dengan latar krim hangat (`#F9FAF7`), hijau zamrud (`#047857`), hero hijau gelap (`#0B2E22`) bersama sorotan pudina (`#34D399`), dan logo bulatan hijau `S` + `ShareCycle`, dial **ENERGY 2 / RHYTHM 2 / MOTION 2**.

## Identiti & Nada
- **Nama produk:** ShareCycle (`DERMA BARANGAN KOMUNITI`)
- **Tujuan:** Mengiklankan dan berkongsi barangan terpakai secara percuma untuk mengamalkan kitar semula dalam komuniti setempat.
- **Logo:** Bulatan hijau zamrud dengan huruf `S` putih di sebelah wordmark `ShareCycle` serta sublabel `DERMA BARANGAN KOMUNITI` (disahkan pemilik mengikut R-23).
- **Tema:** Tema cerah hangat khusus supaya warna dan keadaan sebenar gambar barangan mudah dinilai.
- **Keputusan R-37 daripada rujukan:** Testimoni/kisah komuniti rekaan, lencana pil di atas H1, dan 3 titik hiasan di atas tajuk digugurkan. Maklumat hubungan pada halaman Hubungi ditanda jelas sebagai `[CONTOH]`.

## Dials & Levers
- **ENERGY 2 (Seimbang):** Hero hijau gelap yang jelas di halaman utama, diikuti seksyen manfaat, katalog komuniti, dan halaman maklumat berstruktur.
- **RHYTHM 2 (Konsisten dengan variasi bersebab):** Hero penuh dengan dua CTA -> grid kelebihan komuniti -> katalog 4 lajur (desktop) -> jalur CTA/footer, serta susun atur khusus pada halaman Tentang Kami, Perkhidmatan, dan Hubungi Kami.
- **MOTION 2 (Scroll-reveal & peralihan halus):** Peralihan `motion.css` untuk header berkaca semasa tatal, garis bawah navigasi, hover kad/butang, zoom lembut gambar, dan `IntersectionObserver` scroll-reveal; semuanya dimatikan di bawah `prefers-reduced-motion: reduce`.

## Palet Warna (Disahkan WCAG AA)
- `--bg-page`: `#F9FAF7` (krim hangat), `--bg-subtle`: `#EFF2EB`, `--bg-surface`: `#FFFFFF`
- `--ink-primary`: `#111827` (16.93:1 atas `#F9FAF7`), `--ink-muted`: `#4B5563` (7.21:1 atas `#F9FAF7`)
- `--brand-emerald`: `#047857` (teks putih `#FFFFFF` = 5.48:1), `--brand-emerald-dark`: `#065F46` (7.68:1)
- `--brand-tint`: `#E6F4EE` (teks `#065F46` > 7:1)
- `--hero-bg`: `#0B2E22` bersama `--hero-highlight`: `#34D399` (7.65:1 atas `#0B2E22`)
- `--border-control`: `#6B7280`, `--border-divider`: `#E2E7DF`
