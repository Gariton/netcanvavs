import { Edge, EdgeChange, Node, NodeChange } from "@xyflow/react";

export type C2S_EventMap = {
    join_room: {
        roomId: string;
    };
    cursor: {
        x: number;
        y: number;
    };
    request_room_list: object;
    node_changes: NodeChange<Node>[];
    edge_changes: EdgeChange<Edge>[];
};

export type C2S_Event<K extends keyof C2S_EventMap = keyof C2S_EventMap> = {
    type: K;
    data: C2S_EventMap[K];
};

export type C2S_WebsocketEvent = C2S_Event<keyof C2S_EventMap>
// export type C2S_JoinRoomEvent = C2S_Event<"join_room">;
// export type C2S_CursorEvent = C2S_Event<"cursor">;
// export type C2S_RequestRoomList = C2S_Event<"request_room_list">;
// export type C2S_NodeChanges = C2S_Event<"node_changes">;
// export type C2S_EdgeChanges = C2S_Event<"edge_changes">;
