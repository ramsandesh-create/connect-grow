import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Logs a video view with the viewer's IP and returns a session watermark string.
 * FR-26/28: Stream Guard Tracking.
 */
export const logVideoView = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ videoId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const request = getRequest();
    const ip =
      request.headers.get("cf-connecting-ip") ||
      request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      request.headers.get("x-real-ip") ||
      "0.0.0.0";

    const { error } = await supabase.from("video_audit_logs").insert({
      video_id: data.videoId,
      viewer_id: userId,
      ip_address: ip,
    });

    if (error) {
      console.error("logVideoView insert error:", error);
      return { ok: false, watermark: null };
    }

    return {
      ok: true,
      watermark: `USER-${userId.slice(0, 8)} · IP-${ip} · ${new Date().toISOString()}`,
    };
  });
