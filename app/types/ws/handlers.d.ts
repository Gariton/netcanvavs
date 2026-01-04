import type { WebSocket } from "ws";
import { C2S_Event, C2S_EventMap } from "./events/c2s";

export type HandlerContext = {
    ws: WebSocket;
    userId: string;
}

export type Handler<K extends keyof C2S_EventMap> = (ctx: HandlerContext, msg: C2S_Event<K>) => void | Promise<void>;