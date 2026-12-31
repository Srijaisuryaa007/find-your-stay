import { Client } from "typesense";
import { env } from "@/env";

const globalForTypesense = globalThis as unknown as {
  typesenseClient: Client | undefined;
};

export function getTypesenseClient(): Client {
  if (!globalForTypesense.typesenseClient) {
    globalForTypesense.typesenseClient = new Client({
      nodes: [
        {
          host: env.TYPESENSE_HOST,
          port: env.TYPESENSE_PORT,
          protocol: env.TYPESENSE_PROTOCOL,
        },
      ],
      apiKey: env.TYPESENSE_API_KEY,
      connectionTimeoutSeconds: 2,
    });
  }
  return globalForTypesense.typesenseClient;
}
