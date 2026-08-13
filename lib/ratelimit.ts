import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import type { NextRequest } from "next/server";

/**
 * Herkese açık demo dağıtımında API bütçesini (ElevenLabs + Claude) korumak
 * için IP başına hız sınırı. Upstash Redis ortam değişkenleri tanımlı değilse
 * (ör. yerel geliştirme) sınırlama sessizce devre dışı kalır — deploy edilene
 * kadar kurulum yapılmasını zorunlu kılmaz.
 */

type LimitKind = "audio" | "ask" | "create";

const LIMITS: Record<LimitKind, { tokens: number; window: `${number} ${"s" | "m" | "h" | "d"}` }> = {
  // Ses yükleme = ElevenLabs transkripsiyon + Claude analiz çağrısı tetikler — en pahalısı.
  audio: { tokens: 5, window: "1 h" },
  // Her soru bir Claude çağrısı.
  ask: { tokens: 15, window: "1 h" },
  // Toplantı oluşturma tek başına ucuz (yalnızca blob yazımı) ama spam'e karşı hafif bir sınır.
  create: { tokens: 20, window: "1 h" },
};

const limiters = new Map<LimitKind, Ratelimit>();

function isConfigured(): boolean {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

function getLimiter(kind: LimitKind): Ratelimit {
  let limiter = limiters.get(kind);
  if (!limiter) {
    const cfg = LIMITS[kind];
    limiter = new Ratelimit({
      redis: Redis.fromEnv(),
      limiter: Ratelimit.slidingWindow(cfg.tokens, cfg.window),
      analytics: true,
      prefix: `zapt:${kind}`,
    });
    limiters.set(kind, limiter);
  }
  return limiter;
}

export function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0]?.trim() || "unknown";
  return req.headers.get("x-real-ip") ?? "unknown";
}

export interface RateLimitResult {
  limited: boolean;
  remaining: number;
  resetAt: number; // epoch ms
}

/**
 * `limited: false` döner — hem izin verildiğinde hem de Upstash yapılandırılmamışsa
 * (bu durumda sınırlama devre dışıdır).
 */
export async function checkRateLimit(kind: LimitKind, identifier: string): Promise<RateLimitResult> {
  if (!isConfigured()) {
    return { limited: false, remaining: Infinity, resetAt: 0 };
  }
  const { success, remaining, reset } = await getLimiter(kind).limit(identifier);
  return { limited: !success, remaining, resetAt: reset };
}
