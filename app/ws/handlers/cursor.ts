import { Handler } from "@/types/ws/handlers";
import { rooms, userRoom } from "../state/rooms";
import { broadcastToRoom } from "../utils";

export const Cursorhandler: Handler<"cursor"> = (ctx, msg) => {
    const {userId} = ctx;
    const {x, y} = msg.data;

    const roomId = userRoom.get(userId);
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (!room) return;

    broadcastToRoom(roomId, {
        type: "cursor",
        data: {
            x, y, userId
        }
    }, {excludeUserId: userId});
}