import { Handler } from "@/types/ws/handlers";
import { persistRoom, rooms, userRoom } from "../state/rooms";
import { applyNodeChanges } from "@xyflow/react";
import { broadcastToRoom } from "../utils";

export const NodeChangesHandler: Handler<"node_changes"> = async (ctx, msg) => {
    const {userId} = ctx;
    const roomId = userRoom.get(userId);
    if (!roomId) return;

    const room = rooms.get(roomId);
    if (!room) return;

    const {data} = msg;

    const targetData = data.filter(d => d.type != "select");

    const newNodes = applyNodeChanges(targetData, room.nodes);
    rooms.set(roomId, {
        name: room.name,
        users: room.users,
        edges: room.edges,
        nodes: newNodes.map(n => ({
            id: n.id,
            type: n.type!,
            position: n.position,
            data: n.data,
            width: n.width,
            height: n.height
        }))
    });
    await persistRoom(roomId);

    broadcastToRoom(roomId, {
        type: "node_changes",
        data: targetData
    }, {excludeUserId: userId});
}
