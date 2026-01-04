import { Handler } from "@/types/ws/handlers";
import { DEFAULT_ROOM_NAME, ensureRoom, listRooms, rooms, userRoom, persistRoom } from "../state/rooms";
import { S2C_RoomSnapshot, S2C_UpdateRoomUsers } from "@/types/ws/events/s2c";
import { broadcast, broadcastToRoom } from "../utils";

export const JoinRoomHandler: Handler<"join_room"> = async (ctx, msg) => {
    const {ws, userId} = ctx;
    const {roomId} = msg.data;

    const before = await ensureRoom(roomId);

    const users = Array.from(new Set([...before.users, userId]));
    rooms.set(roomId, {
        name: before.name ?? DEFAULT_ROOM_NAME,
        users,
        nodes: before.nodes,
        edges: before.edges
    });
    userRoom.set(userId, roomId);

    await persistRoom(roomId);

    const room = rooms.get(roomId)!;

    const data: S2C_UpdateRoomUsers = {
        type: "update_room_users",
        data: {
            users: room.users
        }
    }

    broadcastToRoom(roomId, data, {excludeUserId: userId});

    const roomList = await listRooms();
    broadcast({
        type: "response_room_list",
        data: roomList
    });

    const snapshot: S2C_RoomSnapshot = {
        type: "room_snapshot",
        data: {
            users: room.users,
            nodes: room.nodes,
            edges: room.edges
        }
    }
    ws.send(JSON.stringify(snapshot));
}
