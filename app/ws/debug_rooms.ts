import { getRedisClient } from "./redis";
import { ROOM_INDEX_KEY, StoredRoom, roomKey } from "./state/rooms";
import { ensureArchiveTable, getDb, roomArchives } from "./postgres";
import { desc } from "drizzle-orm";

const roomTtlMs = Number(process.env.ROOM_TTL_SECONDS ?? "3600") * 1000;

export type RedisRoomInfo = {
    roomId: string;
    name: string;
    usersCount: number;
    lastAccessMs: number;
    timeToArchiveMs: number;
};

export type ArchivedRoomInfo = {
    roomId: string;
    name: string;
    lastAccess: string;
    archivedAt: string;
};

export async function fetchRedisRooms(): Promise<RedisRoomInfo[]> {
    try {
        const redis = await getRedisClient();
        const ids = await redis.sMembers(ROOM_INDEX_KEY);
        const now = Date.now();

        const rooms: RedisRoomInfo[] = [];
        for (const roomId of ids) {
            const raw = await redis.get(roomKey(roomId));
            if (!raw) continue;

            let stored: StoredRoom;
            try {
                stored = JSON.parse(raw) as StoredRoom;
            } catch {
                continue;
            }

            const lastAccessMs = stored.lastAccess ?? now;
            const usersCount = stored.usersCount ?? 0;
            rooms.push({
                roomId,
                name: stored.name ?? "unknown",
                usersCount,
                lastAccessMs,
                timeToArchiveMs: (lastAccessMs + roomTtlMs) - now
            });
        }

        return rooms.sort((a, b) => a.timeToArchiveMs - b.timeToArchiveMs);
    } catch (err) {
        console.error("[debug] failed to fetch redis rooms", err);
        return [];
    }
}

export async function fetchArchivedRooms(limit = 50): Promise<ArchivedRoomInfo[]> {
    try {
        await ensureArchiveTable();
        const db = getDb();
        const rows = await db.select()
            .from(roomArchives)
            .orderBy(desc(roomArchives.archivedAt))
            .limit(limit);

        return rows.map((row) => ({
            roomId: row.roomId,
            name: row.name,
            lastAccess: row.lastAccess ? new Date(row.lastAccess).toISOString() : "-",
            archivedAt: row.archivedAt ? new Date(row.archivedAt).toISOString() : "-"
        }));
    } catch (err) {
        console.error("[debug] failed to fetch archived rooms", err);
        return [];
    }
}

export async function listDebugRooms() {
    const [redisRooms, archivedRooms] = await Promise.all([
        fetchRedisRooms(),
        fetchArchivedRooms()
    ]);

    return {
        redisRooms,
        archivedRooms,
        roomTtlMs
    };
}
