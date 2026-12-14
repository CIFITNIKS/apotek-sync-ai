---
name: "ApotekSync Tactile Mint"
description: "Sistem desain modern bergaya Soft Bento Tactile dengan kedalaman 3D interaktif dan palet Crisp Nordic Mint & Slate untuk operasional Apotek Gen Z."
---

## Overview

ApotekSync Tactile Mint dirancang untuk pemilik dan tim operasional **Apotek Gen Z** agar pemantauan keuangan, stok per batch (FEFO), kedaluwarsa, dan asisten AI terasa ringan, manusiawi, dan mudah dipindai—bukan seperti software rumah sakit yang kaku atau dashboard AI generik yang gelap dan penuh kilau neon. Gaya visualnya memadukan **Soft Bento Tactile** dengan **kedalaman 3D interaktif** pada kartu fokus utama, berdiri di atas kanvas terang _Cool Porcelain_ yang bersih dan menenangkan.

## Colors

Palet **Crisp Nordic Mint & Slate** memadukan hijau _Forest Teal_ yang tepercaya sebagai warna utama dengan aksen _Amber Honey_ yang hangat untuk penanda prioritas kedaluwarsa dan sorotan penting. Warna semantik _success_, _warning_, dan _error_ hanya digunakan untuk status operasional stok, margin, dan validasi.

```yaml
colors:
  accent: "#D9822B"
  success: "#1B695F"
  warning: "#B26306"
  critical: "#BA1A1A"
  light:
    primary: "#004941"
    on-primary: "#FFFFFF"
    primary-container: "#0F6258"
    on-primary-container: "#93DBCE"
    secondary: "#49635E"
    on-secondary: "#FFFFFF"
    secondary-container: "#CCE9E2"
    on-secondary-container: "#4F6964"
    tertiary: "#633400"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#854800"
    on-tertiary-container: "#FFC18F"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#F7FAF8"
    on-background: "#191C1B"
    surface: "#F7FAF8"
    surface-dim: "#D8DBD9"
    surface-bright: "#F7FAF8"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F2F4F2"
    surface-container: "#ECEEEC"
    surface-container-high: "#E6E9E7"
    surface-container-highest: "#E0E3E1"
    on-surface: "#191C1B"
    surface-variant: "#DAE5E1"
    on-surface-variant: "#3F4946"
    outline: "#6F7976"
    outline-variant: "#BEC9C5"
    inverse-surface: "#2D3130"
    inverse-on-surface: "#EFF1EF"
    inverse-primary: "#8CD4C7"
  dark:
    primary: "#8CD4C7"
    on-primary: "#003731"
    primary-container: "#0F6258"
    on-primary-container: "#93DBCE"
    secondary: "#B0CCC6"
    on-secondary: "#1B3531"
    secondary-container: "#324C47"
    on-secondary-container: "#9FBBB5"
    tertiary: "#FFB77A"
    on-tertiary: "#4C2700"
    tertiary-container: "#854800"
    on-tertiary-container: "#FFC18F"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#101413"
    on-background: "#E0E3E1"
    surface: "#101413"
    surface-dim: "#101413"
    surface-bright: "#363A39"
    surface-container-lowest: "#0B0F0E"
    surface-container-low: "#191C1B"
    surface-container: "#1D201F"
    surface-container-high: "#272B2A"
    surface-container-highest: "#323634"
    on-surface: "#E0E3E1"
    surface-variant: "#3F4946"
    on-surface-variant: "#BEC9C5"
    outline: "#899390"
    outline-variant: "#3F4946"
    inverse-surface: "#E0E3E1"
    inverse-on-surface: "#2D3130"
    inverse-primary: "#1B695F"
```

## Typography

Sistem tipografi memadukan **Plus Jakarta Sans** untuk judul yang hangat dan modern, **Instrument Sans** untuk keterbacaan antarmuka dan tabel operasional yang tinggi, serta **Source Code Pro** untuk kode batch, ID transaksi, dan angka tabular (`tabular-nums`).

```yaml
typography:
  display-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.75px
  display-lg-mobile:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 24px
    fontWeight: 700
    lineHeight: 32px
    letterSpacing: -0.25px
  headline-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: 0px
  title-md:
    fontFamily: "Plus Jakarta Sans"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 13px
    fontWeight: 600
    lineHeight: 18px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.3px
  mono-md:
    fontFamily: "Source Code Pro"
    fontSize: 13px
    fontWeight: 500
    lineHeight: 18px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Source Code Pro"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

Tata letak menggunakan **Fluid Grid** pada perangkat mobile (`< 768px`) dan tablet (`768px–1023px`), serta **Max-Width Bento Grid (`1280px`)** pada laptop/desktop dengan rail navigasi ringkas di sisi kiri. Pada tablet, navigasi berpindah menjadi top bar ringkas dengan grid 2 kolom. Pada mobile, seluruh blok tersusun satu kolom dengan navigasi bawah (_bottom navigation bar_) yang mudah dijangkau ibu jari. Ritme jarak berpatokan pada kelipatan `4px` / `8px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 32px
  page-margin: 20px
```

## Elevation & Depth

Hierarki visual dibangun melalui **Tonal Layers** (`surface` → `surface-container-low` → `surface-container-lowest`) yang dipadukan dengan **Ambient Shadows** tipis bernuansa teal-gelap dan garis tepi halus `outline-variant` (`1px`). Kartu fokus 3D menggunakan lapisan perspektif (`perspective: 1000px`, `transform-style: preserve-3d`) dan elevasi z-layer lembut saat disentuh atau diarahkan kursor, menciptakan kesan taktil tanpa mengorbankan keterbacaan angka.

## Shapes

Bentuk antarmuka mengusung karakter **Soft Bento Tactile**: sudut membulat `16px`–`24px` untuk kartu bento dan panel 3D, `12px` untuk tombol dan input, serta `9999px` (pill) untuk filter periode, tab FEFO, dan badge status.

```yaml
rounded:
  sm: 6px
  DEFAULT: 12px
  md: 16px
  lg: 20px
  xl: 24px
  full: 9999px
```

## Motion & Micro-interaction

Gerakan bersifat responsif, taktil, dan terkendali. Perubahan status tombol dan tab terjadi instan (`120ms`), sementara efek kemiringan 3D interaktif mengikuti pointer secara halus dan kembali ke posisi netral saat kursor meninggalkan kartu. Seluruh animasi menghormati `prefers-reduced-motion` dan hanya menganimasikan `transform` serta `opacity`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  card-tilt:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0.8, 0.2, 1)
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

Komunikasi antarmuka menggunakan Bahasa Indonesia yang **jelas, lugas, dan operasional**. Hindari kalimat promosi yang berlebihan. Gunakan penulisan _Sentence case_ untuk judul dan tombol aksi berbasis kata kerja (_"Tinjau Batch"_, _"Tanya Asisten AI"_, _"Filter Periode"_). Seluruh metrik keuangan memakai format Rupiah ringkas atau penuh dengan `tabular-nums`, dan data demo wajib menampilkan penanda `SINTETIS` secara transparan.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
