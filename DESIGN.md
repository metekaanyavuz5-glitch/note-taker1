# DESIGN.md

## Dünya

**Stüdyo kayıt konsolu.** Koyu fırçalanmış panel (near-black, `panel-850/900`) + krem enstrüman
yüzü/kütük kağıdı (`cream-100`) + kehribar bant ışığı (`amber-400`). Kırmızı (`rec-500`) yalnızca
REC ve yıkıcı eylemler için ayrılmış — hiçbir yerde dekoratif kullanılmaz.

Seed: `0c438925` (concept-seed.mjs, mode: operate, assigned index 5).

## Renk stratejisi

Restrained + tek aksan (kehribar). İki zemin: koyu konsol paneli (kayıt/sohbet/kontroller) ve
krem kağıt (transkript/notlar/görevler/toplantı kartları) — "kayıt cihazı" ve "kağıda dökülen
sonuç" arasındaki materyal karşıtlığı, ürünün STT→not akışını görsel olarak da anlatıyor.

| Token | Kullanım |
|---|---|
| `panel-850/900/950` | Konsol zemin, koyu kartlar |
| `cream-50/100/200` | Kütük kağıdı, enstrüman yüzü, kart zemini |
| `amber-300/400/500` | Aktif sekme, REC olmayan vurgu, bant ışığı, kullanıcı sohbet balonu |
| `rec-400/500/600` | Yalnızca REC durumu ve silme/hata |
| `radium-400/500` | Onay, tamamlandı, "Hazır" durumu |

## Tipografi

- **Space Grotesk** — UI, başlıklar, gövde metni (geometrik, konsol/kadran karakterine uygun)
- **IBM Plex Mono** — zaman kodları, VU-metre okumaları, durum etiketleri (`tabular` sınıfı ile
  hizalı rakamlar)

## Bileşen dili

- **Konsol paneli** (`brushed` + `shadow-panel` + `ring-1 ring-black/40`): kayıt kontrolleri,
  işlem durumu, soru-cevap. Köşeler `--radius-panel` (14px).
- **Kağıt kart** (`paper` sınıfı): toplantı kütüğü, transkript, notlar, görev kartları.
  Sol kenarda ince durum rengi çizgisi (`MeetingCard`).
- **LiveMeter**: gerçek ses seviyesini gösteren fonksiyonel LED bargraph (18 segment,
  yeşil→kehribar→kırmızı geçişli), krem enstrüman yüzü üzerinde.
- **VuIcon**: dekoratif analog kadran (marka aksanı, boşta CSS keyframe ile sallanır) — canlı
  veri taşımaz, yalnızca `LiveMeter` taşır.
- **StatusBadge**: durum noktası (pulse = işlemde) + mono etiket.

## Motion

- `animate-rec-pulse`: REC noktası ve "işlemde" durumları için nefes alma efekti.
- `needle-sweep`: VuIcon'un boşta dekoratif sallanışı.
- `segment-flash`: transkript segmentine atlanınca kehribar flaş (`jumpToSegment`).
- `prefers-reduced-motion` tam destekleniyor (tüm animasyonlar sıfırlanıyor).

## Genişletirken

- Yeni durum eklenecekse `StatusBadge` ve `MeetingCard`'daki `BORDER_COLOR` haritasını birlikte
  güncelle.
- Yeni koyu panel bileşeni eklerken `brushed` + `shadow-[var(--shadow-panel)]` + `ring-1
  ring-black/40` üçlüsünü koru — konsol dilinin imzası bu.
- Kırmızıyı yalnızca REC/silme dışında kullanma; onun dışındaki tüm vurgular kehribar.
