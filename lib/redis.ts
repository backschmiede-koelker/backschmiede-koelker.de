// lib/redis.ts
import { createClient } from "redis";

function createConnection(url: string) {
  return createClient({
    url,
    socket: {
      reconnectStrategy: (retries) => Math.min(1000 * 2 ** retries, 10_000),
    },
  });
}

type RedisConnection = ReturnType<typeof createConnection>;
let client: RedisConnection | null = null;
let connecting: Promise<RedisConnection> | null = null;

function requireRedisUrl() {
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error("Missing REDIS_URL");
  }
  return url;
}

export async function getRedis() {
  if (connecting) return connecting;
  if (client?.isOpen) return client;

  const url = requireRedisUrl();
  const next = createConnection(url);
  next.on("error", (e) => {
    if (process.env.NODE_ENV !== "production") console.error("[redis]", e);
  });
  client = next;

  connecting = next
    .connect()
    .then(() => {
      connecting = null;
      return next;
    })
    .catch((err) => {
      connecting = null;
      client = null;
      throw err;
    });
  return connecting;
}
