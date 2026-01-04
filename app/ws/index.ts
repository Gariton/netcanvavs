import { WebSocketServer } from "ws";
import { v4 as uuidv4 } from "uuid";
import http from "node:http";
import type { Duplex } from "node:stream";
import { userSockets } from "./state/sockets";
import { dispatch } from "./router";
import { userRoom } from "./state/rooms";
import { leaveRoom } from "./utils";
import { S2C_WelcomeEvent } from "@/types/ws/events/s2c";

export function createWsServer () {
    const wss = new WebSocketServer({noServer: true});
    wss.on("connection", (ws) => {
        const userId = uuidv4();
        userSockets.set(userId, ws);

        const welcomeEvent: S2C_WelcomeEvent = {
            type: "welcome",
            data: { userId }
        }
        ws.send(JSON.stringify(welcomeEvent));

        ws.on("message", (raw) => {
            dispatch({ws, userId}, raw.toString());
        });

        ws.on("close", () => {
            const roomId = userRoom.get(userId);
            if (!roomId) return;
            void leaveRoom(roomId, userId);
        })

        ws.on("error", (e) => {
            console.error(e);
        })
    });

    return wss;
}

export function handleUpgrade(
    wss: WebSocketServer,
    req: http.IncomingMessage,
    socket: Duplex,
    head: Buffer
) {
    wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit("connection", ws, req);
    })
}
