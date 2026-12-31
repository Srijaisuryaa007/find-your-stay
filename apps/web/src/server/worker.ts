import { Worker } from "bullmq";
import { env } from "@/env";
import { bumpListingsCacheVersion } from "@/server/cache";
import type { NotificationJobPayload } from "@/server/queues";

/**
 * Starts the BullMQ background worker to process lead notifications and property indexing
 * asynchronously off the HTTP request thread.
 */
export function startStayFinderWorker(): Worker<NotificationJobPayload> | null {
  if (!env.REDIS_URL) return null;

  const worker = new Worker<NotificationJobPayload>(
    "stayfinder-jobs",
    async (job) => {
      if (job.data.type === "index_property") {
        await bumpListingsCacheVersion();
        return { indexed: job.data.propertyId };
      }

      if (job.data.type === "lead_created") {
        // Hook for WhatsApp / Resend email / Expo Push dispatch in production
        return { notifiedOwner: job.data.ownerPhone, propertyId: job.data.propertyId };
      }

      return { skipped: true };
    },
    {
      connection: { url: env.REDIS_URL, maxRetriesPerRequest: null },
      concurrency: 10,
    },
  );

  worker.on("error", (err) => {
    console.error("[StayFinder Worker] Error:", err.message);
  });

  return worker;
}
