import { getRedisClient } from "./redis";
import { ROOM_INDEX_KEY, StoredRoom, roomKey } from "./state/rooms";
import { ensureArchiveTable, getDb, roomArchives } from "./postgres";
import { sql } from "drizzle-orm";

const roomTtlMs = Number(process.env.ROOM_TTL_SECONDS ?? "3600") * 1000;
const intervalMs = Number(process.env.ARCHIVE_INTERVAL_MS ?? "60000");

async function archiveRoom(roomId: string, stored: StoredRoom) {
    const db = getDb();
    const lastAccessMs = stored.lastAccess ?? Date.now();
    await db.insert(roomArchives).values({
        roomId,
        name: stored.name ?? "unknown",
        nodes: stored.nodes ?? [],
        edges: stored.edges ?? [],
        lastAccess: new Date(lastAccessMs)
    }).onConflictDoUpdate({
        target: roomArchives.roomId,
        set: {
            name: sql`excluded.name`,
            nodes: sql`excluded.nodes`,
            edges: sql`excluded.edges`,
            lastAccess: sql`excluded.last_access`,
            archivedAt: sql`now()`
        }
    });
}

async function scanAndArchive(logPrefix = "[archive]") {
    const redis = await getRedisClient();
    const now = Date.now();
    const ids = await redis.sMembers(ROOM_INDEX_KEY);

    for (const roomId of ids) {
        const raw = await redis.get(roomKey(roomId));
        if (!raw) {
            await redis.sRem(ROOM_INDEX_KEY, roomId);
            continue;
        }

        const stored = JSON.parse(raw) as StoredRoom;
        const lastAccess = stored.lastAccess ?? 0;
        const usersCount = stored.usersCount ?? 0;

        const isExpired = (now - lastAccess) >= roomTtlMs;
        const isEmpty = usersCount <= 0;

        if (!isExpired || !isEmpty) continue;

        try {
            await archiveRoom(roomId, stored);
            await redis.multi()
                .del(roomKey(roomId))
                .sRem(ROOM_INDEX_KEY, roomId)
                .exec();
            console.log(`${logPrefix} archived room ${roomId}`);
        } catch (err) {
            console.error(`${logPrefix} failed to archive room ${roomId}`, err);
        }
    }
}

export type ArchiveLoopStopper = () => Promise<void>;

export async function startArchiveLoop(logPrefix = "[archive]"): Promise<ArchiveLoopStopper> {
    console.log(`${logPrefix} loop starting`);
    await ensureArchiveTable();
    await scanAndArchive(logPrefix);

    const timer = setInterval(() => {
        scanAndArchive(logPrefix).catch(err => console.error(`${logPrefix} scan error`, err));
    }, intervalMs);

    const stop: ArchiveLoopStopper = async () => {
        clearInterval(timer);
    };

    return stop;
}
