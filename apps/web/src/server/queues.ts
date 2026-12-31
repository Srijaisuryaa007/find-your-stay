import { Queue } from "bullmq";
import { env } from "@/env";
import { getRedis } from "@/server/rate-limit";

export type NotificationJobPayload =
  | {
      type: "lead_created";
      propertyId: string;
      propertyTitle: string;
      ownerPhone: string;
      seekerName: string;
      seekerPhone: string;
      message: string;
    }
  | {
      type: "index_property";
      propertyId: string;
    };

const globalForQueues = globalThis as unknown as {
  notificationsQueue: Queue | undefined;
};

export async function enqueueJob(payload: NotificationJobPayload): Promise<void> {
  if (!env.REDIS_URL) return;
  const redis = getRedis();
  if (!redis || redis.status !== "ready") return;

  try {
    if (!globalForQueues.notificationsQueue) {
      globalForQueues.notificationsQueue = new Queue("stayfinder-jobs", {
        connection: { url: env.REDIS_URL, maxRetriesPerRequest: 1, enableOfflineQueue: false },
      });
    }
    await globalForQueues.notificationsQueue.add(payload.type, payload, {
      attempts: 3,
      backoff: { type: "exponential", delay: 1000 },
      removeOnComplete: 100,
      removeOnFail: 50,
    });
  } catch {
    // Graceful degradation if Redis/BullMQ is offline in local preview
  }
}
