import type { WebSocket } from "ws";

export const userSockets = new Map<string, WebSocket>();