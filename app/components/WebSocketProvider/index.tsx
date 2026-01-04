'use client';

import { C2S_WebsocketEvent } from "@/types/ws/events/c2s";
import { S2C_EventMap, S2C_WebsocketEvent } from "@/types/ws/events/s2c";
import { createContext, ReactNode, useCallback, useContext, useEffect, useRef, useState } from "react";

type Listener<T extends keyof S2C_EventMap = keyof S2C_EventMap> = (payload: S2C_EventMap[T]) => void;
type ListenerMap = Map<keyof S2C_EventMap, Set<Listener<keyof S2C_EventMap>>>;

export type WebSocketContextType = {
    wsStatus: number;
    sendWsEvent: (data: C2S_WebsocketEvent) => void;
    addListener: <T extends keyof S2C_EventMap>(type: T, fn: Listener<T>) => void;
    removeListener: <T extends keyof S2C_EventMap>(type: T, fn: Listener<T>) => void;
}

const CLOSED_STATE = typeof WebSocket !== "undefined" ? WebSocket.CLOSED : 3;

const WebSocketContext = createContext<WebSocketContextType>({
    wsStatus: CLOSED_STATE,
    sendWsEvent: () => {},
    addListener: () => {},
    removeListener: () => {}
});

export const WebSocketProvider = ({
    children
}: {children: ReactNode}) => {
    const wsRef = useRef<WebSocket | null>(null);
    const listenersRef = useRef<ListenerMap>(new Map());
    const [wsStatus, setWsStatus] = useState<number>(CLOSED_STATE);

    useEffect(() => {
        if (typeof WebSocket === "undefined") return;
        const fallbackUrl = typeof window !== "undefined"
            ? `${window.location.origin.replace(/^http/, "ws")}/ws`
            : null;
        const url = process.env.NEXT_PUBLIC_WS_URL ?? fallbackUrl;
        if (!url) return;

        let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
        let cleanupCurrent: (() => void) | null = null;

        const scheduleReconnect = () => {
            if (reconnectTimer) return;
            reconnectTimer = setTimeout(() => {
                reconnectTimer = null;
                connect();
            }, 5000);
        };

        const connect = () => {
            cleanupCurrent?.();

            const ws = new WebSocket(url);
            wsRef.current = ws;

            const handleOpen = () => setWsStatus(ws.readyState);
            const handleMessage = (event: MessageEvent) => {
                try {
                    const parsed = typeof event.data == "string" ? JSON.parse(event.data) : event.data;
                    if (!parsed || typeof parsed !== "object" || !("type" in parsed)) return;
                    const { type, data } = parsed as S2C_WebsocketEvent;
                    if (!type) return;
                    const handlers = listenersRef.current.get(type) as Set<Listener<typeof type>> | undefined;
                    handlers?.forEach(fn => fn(data as S2C_EventMap[typeof type]));
                } catch (e) {
                    console.error(e);
                }
            };
            const handleCloseOrError = () => {
                setWsStatus(ws.readyState);
                cleanupCurrent?.();
                scheduleReconnect();
            };

            ws.addEventListener("open", handleOpen);
            ws.addEventListener("close", handleCloseOrError);
            ws.addEventListener("error", handleCloseOrError);
            ws.addEventListener("message", handleMessage);

            cleanupCurrent = () => {
                ws.removeEventListener("open", handleOpen);
                ws.removeEventListener("close", handleCloseOrError);
                ws.removeEventListener("error", handleCloseOrError);
                ws.removeEventListener("message", handleMessage);
                if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
                    ws.close();
                }
                if (wsRef.current === ws) {
                    wsRef.current = null;
                }
            };
        };

        connect();

        const listeners = listenersRef.current;
        return () => {
            cleanupCurrent?.();
            if (reconnectTimer) clearTimeout(reconnectTimer);
            listeners.clear();
            wsRef.current = null;
            setWsStatus(CLOSED_STATE);
        }
    }, []);

    const sendWsEvent = useCallback((data: C2S_WebsocketEvent) => {
        const ws = wsRef.current;
        if (!ws || ws.readyState !== WebSocket.OPEN) return;
        ws.send(JSON.stringify(data));
    }, []);

    const addListener = useCallback(<T extends keyof S2C_EventMap>(type: T, fn: Listener<T>) => {
        const current = (listenersRef.current.get(type) as Set<Listener<T>> | undefined) ?? new Set<Listener<T>>();
        current.add(fn);
        listenersRef.current.set(type, current as Set<Listener<keyof S2C_EventMap>>);
    }, []);

    const removeListener = useCallback(<T extends keyof S2C_EventMap>(type: T, fn: Listener<T>) => {
        const current = (listenersRef.current.get(type) as Set<Listener<T> | undefined>);
        if (!current) return;
        current.delete(fn);
        if (!current.size) {
            listenersRef.current.delete(type);
        }
    }, []);

    return (
        <WebSocketContext.Provider
            value={{
                wsStatus,
                sendWsEvent,
                addListener,
                removeListener
            }}
        >
            {children}
        </WebSocketContext.Provider>
    );
}

export const useWebsocket = () => useContext(WebSocketContext);

export const useWsListener = <T extends keyof S2C_EventMap>(
    type: T,
    handler: Listener<T>
) => {
    const {addListener, removeListener} = useWebsocket();
    useEffect(() => {
        addListener(type, handler);
        return () => removeListener(type, handler);
    }, [type, handler, addListener, removeListener]);
}
