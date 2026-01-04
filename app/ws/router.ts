import { Handler, HandlerContext } from "@/types/ws/handlers";
import { Cursorhandler } from "./handlers/cursor";
import { JoinRoomHandler } from "./handlers/join_room";
import { C2S_WebsocketEvent } from "@/types/ws/events/c2s";
import { NodeChangesHandler } from "./handlers/node_changes";

const handlers = new Map<string, Handler>([
    ["join_room", JoinRoomHandler],
    ["cursor", Cursorhandler],
    ["node_changes", NodeChangesHandler]
]);

export async function dispatch (ctx: HandlerContext, raw: string) {
    let msg: C2S_WebsocketEvent;
    try {
        msg = JSON.parse(raw);
    } catch {
        return;
    }

    const handler = handlers.get(msg.type);
    if (!handler) return;
    await handler(ctx, msg);
}