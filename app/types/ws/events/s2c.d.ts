import { Room } from "@/ws/state/rooms";
import { Edge, EdgeChange, Node, NodeChange } from "@xyflow/react";
import { SharedEdge, SharedNode } from "../rooms";

// Single source of truth for all server->client events; S2C_WebsocketEvent is derived from this map.
export type S2C_EventMap = {
    welcome: {
        userId: string;
    };
    update_room_users: {
        users: string[];
    };
    cursor: {
        x: number;
        y: number;
        userId: string;
    };
    room_snapshot: {
        users: string[];
        nodes: SharedNode[];
        edges: SharedEdge[];
    };
    response_room_list: Room[];
    node_changes: NodeChange<Node>[];
    edge_changes: EdgeChange<Edge>[];
};

export type S2C_Event<K extends keyof S2C_EventMap = keyof S2C_EventMap> = {
    type: K;
    data: S2C_EventMap[K];
};

export type S2C_WebsocketEvent = S2C_Event<keyof S2C_EventMap>;
export type S2C_WelcomeEvent = S2C_Event<"welcome">;
export type S2C_UpdateRoomUsers = S2C_Event<"update_room_users">;
export type S2C_CursorEvent = S2C_Event<"cursor">;
export type S2C_RoomSnapshot = S2C_Event<"room_snapshot">;
export type S2C_ResponseRoomList = S2C_Event<"response_room_list">;
export type S2C_NodeChanges = S2C_Event<"node_changes">;
export type S2C_EdgeChanges = S2C_Event<"edge_changes">;
