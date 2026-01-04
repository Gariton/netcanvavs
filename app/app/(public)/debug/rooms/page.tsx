'use client';

import { useInterval } from "@mantine/hooks";
import { useEffect, useMemo, useState, type CSSProperties } from "react";

type RedisRoomInfo = {
    roomId: string;
    name: string;
    usersCount: number;
    lastAccessMs: number;
    timeToArchiveMs: number;
};

type ArchivedRoomInfo = {
    roomId: string;
    name: string;
    lastAccess: string;
    archivedAt: string;
};

type DebugRoomsResponse = {
    redisRooms: RedisRoomInfo[];
    archivedRooms: ArchivedRoomInfo[];
    roomTtlMs: number;
};

const REFRESH_MS = Number(process.env.NEXT_PUBLIC_DEBUG_REFRESH_MS ?? "3000");

export default function DebugRoomsPage() {
    const [data, setData] = useState<DebugRoomsResponse | null>(null); 

    const refresh = async () => {
        try {
            const res = await fetch("/api/debug/rooms", {cache: "no-store"});
            if (!res.ok) return;
            const json = await res.json() as DebugRoomsResponse;
            setData(json);
        } catch (err) {
            console.error("[debug] fetch failed", err);
        }
    };

    const interval = useInterval(() => void refresh(), REFRESH_MS);

    useEffect(() => {
        interval.start();
        return interval.stop;
    }, [interval]);

    const ttlHuman = useMemo(() => {
        if (!data) return "-";
        const sec = data.roomTtlMs / 1000;
        if (sec < 60) return `${sec}s`;
        const min = sec / 60;
        return `${min}m`;
    }, [data]);

    return (
        <main style={styles.main}>
            <header style={styles.header}>
                <div>
                    <h1 style={{margin: 0}}>Room Debug</h1>
                    <p style={{margin: "4px 0 0", color: "#555"}}>
                        TTL: {ttlHuman} / refresh: {REFRESH_MS / 1000}s
                    </p>
                </div>
                <button style={styles.button} onClick={() => void refresh()}>
                    手動更新
                </button>
            </header>

            <section style={{marginTop: 24}}>
                <h2>Redis rooms</h2>
                {!data && <p>読み込み中...</p>}
                {data && data.redisRooms.length === 0 && <p>Redisにルームはありません</p>}
                {data && data.redisRooms.length > 0 && (
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.cell}>Room ID</th>
                                <th style={styles.cell}>Name</th>
                                <th style={styles.cell}>Users</th>
                                <th style={styles.cell}>Last Access</th>
                                <th style={styles.cell}>Time to archive</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.redisRooms.map((room) => (
                                <tr key={room.roomId}>
                                    <td style={styles.cell}>{room.roomId}</td>
                                    <td style={styles.cell}>{room.name}</td>
                                    <td style={styles.cell}>{room.usersCount}</td>
                                    <td style={styles.cell}>{new Date(room.lastAccessMs).toLocaleString()}</td>
                                    <td style={styles.cell}>{formatMs(room.timeToArchiveMs)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>

            <section style={{marginTop: 32}}>
                <h2>Archived rooms (Postgres)</h2>
                {data && data.archivedRooms.length === 0 && <p>アーカイブ済みのルームはありません</p>}
                {data && data.archivedRooms.length > 0 && (
                    <table style={styles.table}>
                        <thead>
                            <tr>
                                <th style={styles.cell}>Room ID</th>
                                <th style={styles.cell}>Name</th>
                                <th style={styles.cell}>Last Access</th>
                                <th style={styles.cell}>Archived At</th>
                            </tr>
                        </thead>
                        <tbody>
                            {data.archivedRooms.map((room) => (
                                <tr key={room.roomId}>
                                    <td style={styles.cell}>{room.roomId}</td>
                                    <td style={styles.cell}>{room.name}</td>
                                    <td style={styles.cell}>{formatDate(room.lastAccess)}</td>
                                    <td style={styles.cell}>{formatDate(room.archivedAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                )}
            </section>
        </main>
    );
}

const formatMs = (ms: number) => {
    if (ms <= 0) return "ready to archive";
    const sec = Math.floor(ms / 1000);
    if (sec < 60) return `${sec}s`;
    const min = Math.floor(sec / 60);
    if (min < 60) return `${min}m`;
    const hr = Math.floor(min / 60);
    return `${hr}h ${min % 60}m`;
};

const formatDate = (iso: string) => {
    if (!iso || iso === "-") return "-";
    const d = new Date(iso);
    return d.toLocaleString();
};

const styles: Record<string, CSSProperties> = {
    main: {padding: "24px", fontFamily: "Inter, system-ui, sans-serif"},
    header: {display: "flex", justifyContent: "space-between", alignItems: "center"},
    button: {
        padding: "8px 12px",
        borderRadius: "6px",
        border: "1px solid #ccc",
        background: "white",
        cursor: "pointer"
    },
    table: {width: "100%", borderCollapse: "collapse"},
    cell: {
        borderBottom: "1px solid #ccc",
        textAlign: "left",
        padding: "8px"
    }
};
