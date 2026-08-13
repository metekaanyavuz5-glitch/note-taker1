import { NextResponse } from "next/server";

/**
 * Vercel Blob'a erişilemediğinde (ör. BLOB_READ_WRITE_TOKEN eksik/yanlış) tüm
 * store.ts çağrıları fırlatır. Route handler'larda bunu yakalayıp anlaşılır
 * bir Türkçe hataya çeviriyoruz — aksi halde jenerik bir 500 sayfası döner ve
 * arayüzde sonsuz yükleniyor görünümüne yol açar.
 */
export function storageErrorResponse(err: unknown) {
  console.error("[storage]", err);
  return NextResponse.json(
    {
      error:
        "Depolamaya erişilemedi. BLOB_READ_WRITE_TOKEN ortam değişkeninin doğru ayarlandığından emin ol (README → Vercel'de yayınlama).",
    },
    { status: 503 },
  );
}
