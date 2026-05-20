import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/**
 * Send / upsert an interest signal. If a reciprocal pending signal exists,
 * flip BOTH to mutual_interest. FR-10 Double-Opt-In.
 */
export const sendInterest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input) => z.object({ receiverId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const senderId = userId;
    const receiverId = data.receiverId;

    if (senderId === receiverId) {
      throw new Error("Cannot signal interest in yourself.");
    }

    // Check reciprocal
    const { data: counter } = await supabase
      .from("match_signals")
      .select("id, status")
      .eq("sender_id", receiverId)
      .eq("receiver_id", senderId)
      .maybeSingle();

    if (counter) {
      // Mutual! Update both
      await supabase
        .from("match_signals")
        .update({ status: "mutual_interest" })
        .eq("id", counter.id);

      await supabase
        .from("match_signals")
        .upsert(
          {
            sender_id: senderId,
            receiver_id: receiverId,
            status: "mutual_interest",
          },
          { onConflict: "sender_id,receiver_id" }
        );

      return { status: "mutual_interest" as const };
    }

    // Plain pending signal
    const { error } = await supabase
      .from("match_signals")
      .upsert(
        { sender_id: senderId, receiver_id: receiverId, status: "pending" },
        { onConflict: "sender_id,receiver_id" }
      );

    if (error) throw new Error(error.message);
    return { status: "pending" as const };
  });
