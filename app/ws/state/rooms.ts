import { SharedEdge, SharedNode } from "@/types/ws/rooms";
import { getRedisClient } from "../redis";
import { getPgPool } from "../postgres";

export type RoomId = string;
export type Room = {
    name: string;
    users: string[];
    nodes: SharedNode[];
    edges: SharedEdge[];
    lastAccess?: number;
}

export type StoredRoom = {
    name: string;
    nodes: SharedNode[];
    edges: SharedEdge[];
    lastAccess: number;
    usersCount: number;
}

export const DEFAULT_ROOM_NAME = "新しいキャンバス";

export const ROOM_INDEX_KEY = "rooms:index";
export const roomKey = (roomId: RoomId) => `room:${roomId}`;

const now = () => Date.now();

const serializeRoom = (room: Room, touch: boolean): StoredRoom => ({
    name: room.name,
    nodes: room.nodes,
    edges: room.edges,
    lastAccess: touch ? now() : (room.lastAccess ?? now()),
    usersCount: room.users.length
});

export const rooms: Map<RoomId, Room> = new Map();
export const userRoom: Map<string, RoomId> = new Map();

async function loadFromArchive(roomId: RoomId): Promise<Room | null> {
    try {
        const pool = getPgPool();
        const res = await pool.query(`
            SELECT name, nodes, edges, extract(epoch from last_access) AS last_access
            FROM room_archives
            WHERE room_id = $1
            LIMIT 1
        `, [roomId]);

        if (res.rowCount <= 0) return null;
        const row = res.rows[0];
        const lastAccessSec = row.last_access ? Number(row.last_access) : null;
        const lastAccess = lastAccessSec ? Math.floor(lastAccessSec * 1000) : now();

        return {
            name: row.name ?? DEFAULT_ROOM_NAME,
            nodes: row.nodes ?? [],
            edges: row.edges ?? [],
            users: [],
            lastAccess
        };
    } catch (err) {
        console.error(`[rooms] failed to load room ${roomId} from postgres`, err);
        return null;
    }
}

export async function ensureRoom(roomId: RoomId): Promise<Room> {
    const cached = rooms.get(roomId);
    if (cached) return cached;

    try {
        const redis = await getRedisClient();
        const raw = await redis.get(roomKey(roomId));

        if (raw) {
            const stored = JSON.parse(raw) as StoredRoom;
            const restored: Room = {
                ...stored,
                users: [],
                lastAccess: stored.lastAccess ?? now()
            };
            rooms.set(roomId, restored);
            return restored;
        }
    } catch (err) {
        console.error(`[rooms] failed to load room ${roomId} from redis`, err);
    }

    const archived = await loadFromArchive(roomId);
    if (archived) {
        rooms.set(roomId, archived);
        await persistRoom(roomId);
        return archived;
    }

    const fresh: Room = {
        name: DEFAULT_ROOM_NAME,
        users: [],
        nodes: [],
        edges: [],
        lastAccess: now()
    };
    rooms.set(roomId, fresh);
    await persistRoom(roomId, {touch: false});
    return fresh;
}

export async function persistRoom(roomId: RoomId, options?: {touch?: boolean}) {
    const room = rooms.get(roomId);
    if (!room) return;

    const touch = options?.touch ?? true;
    const stored = serializeRoom(room, touch);
    const nextRoom: Room = {
        ...room,
        lastAccess: stored.lastAccess
    };
    rooms.set(roomId, nextRoom);

    try {
        const redis = await getRedisClient();
        await Promise.all([
            redis.set(roomKey(roomId), JSON.stringify(stored)),
            redis.sAdd(ROOM_INDEX_KEY, roomId)
        ]);
    } catch (err) {
        console.error(`[rooms] failed to persist room ${roomId}`, err);
    }
}

export async function listRooms(): Promise<Room[]> {
    const result: Room[] = [];
    const seen = new Set<RoomId>();

    for (const [roomId, room] of rooms.entries()) {
        result.push(room);
        seen.add(roomId);
    }

    try {
        const redis = await getRedisClient();
        const ids = await redis.sMembers(ROOM_INDEX_KEY);
        for (const roomId of ids) {
            if (seen.has(roomId)) continue;
            const raw = await redis.get(roomKey(roomId));
            if (!raw) continue;
            const stored = JSON.parse(raw) as StoredRoom;
            result.push({
                ...stored,
                users: [],
                lastAccess: stored.lastAccess
            });
        }
    } catch (err) {
        console.error("[rooms] failed to list rooms from redis", err);
    }

    return result;
}
