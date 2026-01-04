import { createClient, type RedisClientType } from "redis";

const redisUrl = process.env.REDIS_URL ?? "redis://localhost:6379";

let client: RedisClientType | null = null;
let connecting: Promise<RedisClientType> | null = null;

export async function getRedisClient(): Promise<RedisClientType> {
    if (client) return client;

    if (!connecting) {
        const nextClient = createClient({url: redisUrl});
        nextClient.on("error", (err) => {
            console.error("[redis] client error", err);
        });

        connecting = nextClient.connect()
            .then(() => {
                client = nextClient;
                return nextClient;
            })
            .catch((err) => {
                connecting = null;
                throw err;
            });
    }

    return connecting;
}
