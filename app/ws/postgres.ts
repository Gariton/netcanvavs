import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { pgTable, jsonb, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { SharedEdge, SharedNode } from "@/types/ws/rooms";

const postgresUrl = process.env.POSTGRES_URL ?? "postgresql://netcanvas:netcanvas@postgres:5432/netcanvas";

export const roomArchives = pgTable("room_archives", {
    roomId: text("room_id").primaryKey(),
    name: text("name").notNull(),
    nodes: jsonb("nodes").$type<SharedNode[]>().notNull(),
    edges: jsonb("edges").$type<SharedEdge[]>().notNull(),
    lastAccess: timestamp("last_access", {withTimezone: true, mode: "date"}).notNull(),
    archivedAt: timestamp("archived_at", {withTimezone: true, mode: "date"}).notNull().defaultNow()
});

let pool: Pool | null = null;
let db: ReturnType<typeof drizzle> | null = null;

export function getPgPool(): Pool {
    if (!pool) {
        pool = new Pool({
            connectionString: postgresUrl
        });
    }
    return pool;
}

export function getDb() {
    if (!db) {
        db = drizzle(getPgPool(), {schema: {roomArchives}});
    }
    return db;
}

export async function ensureArchiveTable() {
    const database = getDb();
    await database.execute(sql`
        CREATE TABLE IF NOT EXISTS room_archives (
            room_id text PRIMARY KEY,
            name text NOT NULL,
            nodes jsonb NOT NULL,
            edges jsonb NOT NULL,
            last_access timestamptz NOT NULL,
            archived_at timestamptz NOT NULL DEFAULT now()
        );
    `);
}
