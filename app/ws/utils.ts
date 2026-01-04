import { S2C_Event, S2C_EventMap, S2C_WebsocketEvent } from "@/types/ws/events/s2c";
import { RoomId, rooms, userRoom, listRooms, persistRoom } from "./state/rooms";
import { userSockets } from "./state/sockets";

export const broadcastToRoom = <K extends keyof S2C_EventMap>(
    roomId: RoomId,
    message: S2C_Event<K>,
    options?: {excludeUserId?: string}
) => {
    const room = rooms.get(roomId);
    if (!room) return;

    const json = JSON.stringify(message);
    for (const uid of room.users) {
        if (options?.excludeUserId && uid === options.excludeUserId) continue;
        const sock = userSockets.get(uid);
        if (!sock || sock.readyState !== WebSocket.OPEN) continue;
        sock.send(json);
    }
}

export const broadcast = <K extends keyof S2C_EventMap>(
    message: S2C_Event<K>
) => {
    const json = JSON.stringify(message);
    for (const ws of Array.from(userSockets.values())) {
        ws.send(json);
    }
}

export const leaveRoom = async (roomId: RoomId, userId: string) => {
    const room = rooms.get(roomId);
    if (!room) return;

    const after = {
        ...room,
        users: room.users.filter(uid => uid!==userId)
    }
    rooms.set(roomId, after);

    userRoom.delete(userId);
    userSockets.delete(userId);

    const updateRoomUsersData: S2C_WebsocketEvent = {
        type: "update_room_users",
        data: { users: after.users }
    };
    broadcastToRoom(roomId, updateRoomUsersData, {excludeUserId: userId});

    await persistRoom(roomId);

    const responseRoomListData: S2C_WebsocketEvent = {
        type: "response_room_list",
        data: await listRooms()
    }
    broadcast(responseRoomListData);
}
