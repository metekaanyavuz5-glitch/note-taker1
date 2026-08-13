# PRODUCT.md

> Kaynak: kullanıcının açık brief'i + oturum içi 3 soruluk seçim (STT motoru, LLM anahtarı, kayıt yöntemi). Aşağıdaki maddelerden **varsayım** olanlar ayrıca işaretlendi.

## Ne

**Zapt** — Türkçe toplantılar için yapay zekâ destekli not defteri. Granola'nın yaptığını Türkçe'de gerçekten doğru yapan bir uygulama.

Akış: ses → transkript → düzeltilmiş transkript → notlar + TODO → notların üzerinde soru-cevap.

## Kim için

- Türkiye'de Google Meet / Zoom üzerinden Türkçe toplantı yapan ekipler: ürün, satış, ajans, danışmanlık.
- Toplantıda not tutmak yerine konuşmaya odaklanmak isteyen, ama toplantı sonrası "kim neyi ne zamana kadar yapacaktı" sorusunun cevabını isteyen kişiler.
- Birincil kullanıcı = toplantıyı kaydeden kişi. İkincil = notu sonradan okuyan ekip arkadaşı.

## Neden var (asıl problem)

Mevcut araçlar (Granola dahil) Türkçe'de kötü:

1. **ASR hataları.** Türkçe'de özel isimler, şirket/ürün adları, İngilizce iş jargonu ("deadline", "sprint", "onboarding") yanlış yazıya dökülüyor. `ı/i`, `İ/I`, `ş/s`, `ğ/g` karışıyor.
2. **Çeviri kokan notlar.** LLM İngilizce düşünüp Türkçe'ye çeviriyor; sonuç resmi, yapay, "Toplantı katılımcıları tarafından tartışılmıştır" tarzı.
3. **Görev çıkarımı yüzeysel.** "Ben bakarım", "sana dönerim", "haftaya konuşuruz" gibi Türkçe'de üstü kapalı sorumluluk ifadeleri TODO'ya dönmüyor.
4. **Göreli tarihler çözülmüyor.** "Önümüzdeki salı", "ay sonuna kadar", "haftaya" tarihe çevrilmiyor.

Bu 4 madde ürünün varlık sebebi. Her teknik karar buna hizmet etmeli.

## Teknik gerçekler (kullanıcı tarafından seçildi)

- **STT:** ElevenLabs Scribe (`scribe_v2`), `language_code: tr`, diarization + kelime bazlı timestamp.
- **LLM:** Anthropic Claude (`claude-opus-5`), yapılandırılmış çıktı (Zod schema) ile not/görev çıkarma ve soru-cevap.
- **Kayıt:** Tarayıcıdan sekme sesi + mikrofon miksleme (`getDisplayMedia` + `getUserMedia`) **ve** hazır ses/video dosyası yükleme.
- **Depolama:** Vercel Blob (public) — toplantı JSON kayıtları ve ses dosyaları. *(değişti: proje başta yerel dosya sistemiydi; "bu bir websitesi olacak, Vercel'e herkese açık deploy edilecek" kararıyla Blob'a taşındı — serverless fonksiyonlarda kalıcı disk yok.)*
- **Arama/soru-cevap:** Ayrı bir retrieval katmanı yok — transkript zaten kısa olduğu için tamamı doğrudan Claude'un bağlamına veriliyor, alıntılı cevap dönüyor. Toplantı çok uzarsa (saatler) bu yaklaşım context sınırına yaklaşabilir, henüz karşılaşılmadı.
- Platform: web (Next.js 15 App Router, TypeScript, Tailwind v4), Vercel'de host ediliyor.
- **Hız sınırlama:** Herkese açık demo olduğu için Upstash Redis ile IP başına saatlik limit (ses işleme: 5, soru-cevap: 15, toplantı oluşturma: 20) — API bütçesini korumak için. Yetkilendirme yok, bilinçli bir tercih (bkz. Kapsam dışı).

## Başarı neye benziyor

Toplantı biter → 2 dakika içinde kullanıcı elinde şu var:
- Okunabilir, düzeltilmiş Türkçe transkript (konuşmacı ayrımlı, zaman damgalı)
- Toplantının 5 satırlık özeti + başlıklara ayrılmış notlar
- Kime atandığı ve ne zamana kadar olduğu belli, tarihi çözülmüş TODO listesi
- "Fiyatlandırma konusunda ne karar verdik?" diye sorabildiği, cevabı transkriptteki dakikaya link veren bir arama

Kullanıcı transkripti elle düzeltmek zorunda kalmıyorsa kazandık.

## Kapsam dışı (şimdilik)

- Kullanıcı hesabı / giriş / yetkilendirme — site herkese açık demo olarak tasarlandı, kimlik doğrulama yerine IP başına hız sınırı kullanılıyor. *(Önemli: bu demektir ki toplantı verileri — transkript, notlar — tahmin edilemez ama teknik olarak herkese açık bir Blob URL'sinde duruyor. Hassas toplantılar için uygun değil, bunu deploy notunda kullanıcıya açıkça belirttim.)*
- Toplantı paylaşımı/ekip alanı — her toplantı sadece kendi linkinden erişilebilir, aralarında bir "hesap" bağı yok
- Takvim entegrasyonu, Slack/Jira'ya TODO gönderme
- Canlı (gerçek zamanlı) transkript akışı — kayıt bitince işleniyor
- Zoom masaüstü uygulamasının sistem sesi (Electron gerekirdi; kullanıcı tarayıcı yolunu seçti)

## Ton

Türkçe, sen dili, kısa. Ürün Türkçe konuşan bir meslektaş gibi yazmalı — "İşlem başarıyla tamamlanmıştır" değil, "Notlar hazır". Hiçbir yerde çeviri kokusu olmayacak.
