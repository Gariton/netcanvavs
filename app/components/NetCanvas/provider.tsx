import { createContext, Dispatch, ReactNode, SetStateAction, useContext, useMemo, useRef, useState } from "react";
import { useWsListener } from "../WebSocketProvider";
import { applyEdgeChanges, applyNodeChanges, Edge, Node, XYPosition } from "@xyflow/react";

type CursorContextType = {
    uid: string | null;
    cursors: Record<string, XYPosition>;
}

const CursorContext = createContext<CursorContextType>({
    uid: null,
    cursors: {},
});

type BlocksContextType = {
    nodes: Node[];
    edges: Edge[];
    setLocalNodes: Dispatch<SetStateAction<Node[]>>;
    setRemoteNodes: Dispatch<SetStateAction<Node[]>>;
    setLocalEdges: Dispatch<SetStateAction<Edge[]>>;
    setRemoteEdges: Dispatch<SetStateAction<Edge[]>>;
}

const BlocksContext = createContext<BlocksContextType>({
    nodes: [],
    edges: [],
    setLocalNodes: () => {},
    setRemoteNodes: () => {},
    setLocalEdges: () => {},
    setRemoteEdges: () => {}
});

export const NetCanvasProvider = ({
    children
}: {children: ReactNode}) => {
    const uidRef = useRef<string | null>(null);
    const [uid, setUid] = useState<string | null>(null);

    const refIdRef = useRef<number | null>(null);
    const cursorsRef = useRef<Record<string, XYPosition>>({});
    const [cursors, setCursors] = useState<Record<string, XYPosition>>({});

    const [localNodes, setLocalNodes] = useState<Node[]>([]);
    const [remoteNodes, setRemoteNodes] = useState<Node[]>([]);
    const [localEdges, setLocalEdges] = useState<Edge[]>([]);
    const [remoteEdges, setRemoteEdges] = useState<Edge[]>([]);

    const mergedNodes = useMemo(() => {
        return [...localNodes, ...remoteNodes];
    }, [localNodes, remoteNodes]);
    const mergedEdges = useMemo(() => {
        return [...localEdges, ...remoteEdges];
    }, [localEdges, remoteEdges]);

    useWsListener("welcome", (data) => {
        uidRef.current = data.userId;
        setUid(data.userId);
    });

    useWsListener("cursor", (data) => {
        cursorsRef.current[data.userId] = {
            x: data.x,
            y: data.y
        };
        if (refIdRef.current === null) {
            refIdRef.current = requestAnimationFrame(() => {
                refIdRef.current = null;
                setCursors({...cursorsRef.current});
            })
        }
    })

    useWsListener("update_room_users", (data) => {
        const delUsers = Object.entries(cursorsRef.current)
            .filter(([uid]) => !data.users.includes(uid))
            .map(([uid])=>uid);
        for (const uid of delUsers) delete cursorsRef.current[uid];
        setCursors({...cursorsRef.current});
    });

    useWsListener("room_snapshot", (data) => {
        setRemoteNodes(data.nodes);
        setRemoteEdges(data.edges);
    });

    useWsListener("node_changes", (data) => {
        setRemoteNodes(s => applyNodeChanges(data, s));
    })

    useWsListener("edge_changes", (data) => {
        setRemoteEdges(s => applyEdgeChanges(data, s));
    })

    return (
        <CursorContext.Provider value={{ uid, cursors }}>
            <BlocksContext.Provider value={{
                nodes: mergedNodes,
                edges: mergedEdges,
                setLocalNodes, setLocalEdges,
                setRemoteNodes, setRemoteEdges
            }}>
                {children}
            </BlocksContext.Provider>
        </CursorContext.Provider>
    );
}

export const useNetCanvasCursors = () => useContext(CursorContext);
export const useNetCanvasBlocks = () => useContext(BlocksContext);
