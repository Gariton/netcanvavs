import { applyNodeChanges, Background, Dimensions, Edge, Node, NodeChange, Panel, ReactFlow, ReactFlowProvider, useReactFlow, XYPosition } from "@xyflow/react";
import { MouseEvent as ReactMouseEvent, memo, useCallback, useEffect, useRef, useState } from "react";
import { v4 as uuidv4 } from "uuid";

import "@xyflow/react/dist/style.css";
import { RemoteCursor } from "./RemoteCursor";
import { useWebsocket } from "../WebSocketProvider";
import { C2S_WebsocketEvent } from "@/types/ws/events/c2s";
import { NetCanvasProvider, useNetCanvasBlocks } from "./provider";
import { ToolMenu } from "./ToolMenu";
import { DragRectTool } from "./DragRectTool";
import { CircleNode } from "./nodes/Circle";
import { TriangleNode } from "./nodes/Triangle";
import { SquareNode } from "./nodes/Square";
import { StarNode } from "./nodes/Star";
import { ExplosionNode } from "./nodes/Explosion";
import { FreehandTool } from "./FreehandTool";
import { FreehandNode } from "./nodes/Freehand";
import { TextNode } from "./nodes/Text";

export type NetCanvasProps = {
    roomId: string;
    withCursors?: boolean;
}

export type ModeMap = {
    move: object;
    select: object;
    freehand: {size?: number; pen?: "pen" | "brush" | "eraser"; color?: string};
    text: object;
    shape: {shape?: "circle" | "triangle" | "square" | "star" | "explosion"};
}
export type Mode<K extends keyof ModeMap = keyof ModeMap> = {
    type: K;
    options: ModeMap[K];
}

let lastSent = 0;

const isLocal = (id: string) => id.startsWith("local:");
const isEditableTarget = (target: EventTarget | null) => {
    if (!(target instanceof HTMLElement)) return false;
    const tag = target.tagName.toLowerCase();
    return tag === "input"
        || tag === "textarea"
        || target.isContentEditable
        || !!target.closest("[contenteditable='true']");
};

type Snapshot = {
    nodes: Node[];
    edges: Edge[];
};

const cloneSnapshot = (nodes: Node[], edges: Edge[]): Snapshot => ({
    nodes: nodes.map(node => ({
        ...node,
        data: node.data ? {...node.data} : node.data,
        position: {...node.position}
    })),
    edges: edges.map(edge => ({...edge}))
});

const nodeTypes = {
    circle: CircleNode,
    triangle: TriangleNode,
    square: SquareNode,
    star: StarNode,
    explosion: ExplosionNode,
    freehand: FreehandNode,
    text: TextNode
}

const Flow = ({
    roomId,
    withCursors = true
}: NetCanvasProps) => {
    const {getViewport, addNodes, getIntersectingNodes} = useReactFlow();
    const {wsStatus, sendWsEvent} = useWebsocket();
    const [mode, setMode] = useState<Mode>({ type: "move", options: {} });
    const {nodes, edges, setRemoteNodes, setLocalNodes, setLocalEdges, setRemoteEdges} = useNetCanvasBlocks();

    const nodesRef = useRef(nodes);
    const edgesRef = useRef(edges);
    useEffect(() => { nodesRef.current = nodes; }, [nodes]);
    useEffect(() => { edgesRef.current = edges; }, [edges]);

    const historyRef = useRef<Snapshot[]>([]);
    const historyIndexRef = useRef<number>(-1);
    const historyReadyRef = useRef(false);

    const clipboardRef = useRef<Snapshot | null>(null);
    const clipboardOriginRef = useRef<XYPosition | null>(null);
    const pasteBumpRef = useRef(0);

    const recordSnapshot = useCallback(() => {
        const snapshot = cloneSnapshot(nodesRef.current, edgesRef.current);
        const trimmed = historyRef.current.slice(0, historyIndexRef.current + 1);
        trimmed.push(snapshot);
        historyRef.current = trimmed.slice(-50);
        historyIndexRef.current = historyRef.current.length - 1;
        historyReadyRef.current = true;
    }, []);

    const applySnapshot = useCallback((snapshot: Snapshot) => {
        const localNodes = snapshot.nodes.filter(n => isLocal(n.id));
        const remoteNodes = snapshot.nodes.filter(n => !isLocal(n.id));
        setLocalNodes(localNodes);
        setRemoteNodes(remoteNodes);

        const localEdges = snapshot.edges.filter(e => isLocal(e.id));
        const remoteEdges = snapshot.edges.filter(e => !isLocal(e.id));
        setLocalEdges(localEdges);
        setRemoteEdges(remoteEdges);
    }, [setLocalNodes, setRemoteNodes, setLocalEdges, setRemoteEdges]);

    const undo = useCallback(() => {
        if (!historyReadyRef.current) return;
        if (historyIndexRef.current <= 0) return;
        historyIndexRef.current -= 1;
        applySnapshot(historyRef.current[historyIndexRef.current]);
    }, [applySnapshot]);

    const redo = useCallback(() => {
        if (!historyReadyRef.current) return;
        if (historyIndexRef.current >= historyRef.current.length - 1) return;
        historyIndexRef.current += 1;
        applySnapshot(historyRef.current[historyIndexRef.current]);
    }, [applySnapshot]);

    useEffect(() => {
        if (historyReadyRef.current) return;
        if (!nodes.length && !edges.length) return;
        recordSnapshot();
    }, [nodes.length, edges.length, recordSnapshot]);

    useEffect(() => {
        if (wsStatus !== WebSocket.OPEN) return;
        sendWsEvent({
            type: "join_room",
            data: { roomId }
        });
    }, [roomId, wsStatus, sendWsEvent]);

    const onPaneMouseMoveHandler = useCallback((e: ReactMouseEvent<Element>) => {
        if (wsStatus !== WebSocket.OPEN) return;
        const now = performance.now();
        if (now - lastSent < 100) return;
        lastSent = now;

        const bounds = e.currentTarget.getBoundingClientRect();

        const point = {
            x: e.clientX - bounds.left,
            y: e.clientY - bounds.top
        }

        const viewport = getViewport();
        const payload: C2S_WebsocketEvent = {
            type: "cursor",
            data: {
                x: (point.x - viewport.x) / viewport.zoom,
                y: (point.y - viewport.y) / viewport.zoom
            }
        }
        sendWsEvent(payload);
    }, [wsStatus, getViewport, sendWsEvent]);

    const onNodesChange = useCallback((changes: NodeChange<Node>[]) => {
        const shouldRecord = changes.some(c => {
            if (c.type === "select") return false;
            if (c.type === "position" && c.dragging) return false;
            return true;
        });
        if (shouldRecord) recordSnapshot();
        const local = changes.filter(c => c.type == "add" ? isLocal(c.item.id) : isLocal(c.id));
        const remote = changes.filter(c => c.type == "add" ? !isLocal(c.item.id) : !isLocal(c.id));
        if (local.length) setLocalNodes(s => applyNodeChanges(local, s));
        if (remote.length) {
            sendWsEvent({type: "node_changes", data: remote});
            setRemoteNodes(s => applyNodeChanges(remote, s));
        }
    }, [recordSnapshot, sendWsEvent, setLocalNodes, setRemoteNodes]);

    const onSelectMove = useCallback((position: XYPosition, dimensions: Dimensions) => {
        const rect = {
            x: position.x,
            y: position.y,
            width: dimensions.width,
            height: dimensions.height
        };
        const selectedIds = new Set(getIntersectingNodes(rect, true).map(node => node.id));
        const applySelection = (list: Node[]) => list.map(node => {
            const selected = selectedIds.has(node.id);
            return node.selected === selected ? node : {...node, selected};
        });

        setLocalNodes(applySelection);
        setRemoteNodes(applySelection);
    }, [getIntersectingNodes, setLocalNodes, setRemoteNodes]);

    const onShapeConfirmed = useCallback((position: XYPosition, dimensions: Dimensions) => {
        if (mode.type !== "shape") return;
        addNodes({
            id: uuidv4(),
            type: (mode as Mode<"shape">).options.shape ?? "circle",
            position,
            ...dimensions,
            data: {
                fill: "var(--mantine-primary-color-filled)",
                stroke: null,
                strokeWidth: 3
            }
        });
        setMode({type: "move", options: {}});
    }, [mode, addNodes]);

    const onShapeTextConfirmed = useCallback((position: XYPosition, dimensions: Dimensions) => {
        if (mode.type !== "text") return;
        addNodes({
            id: uuidv4(),
            type: "text",
            position,
            ...dimensions,
            data: {
                content: ""
            }
        })
        setMode({type: "move", options: {}});
    }, [mode, addNodes]);

    const handleCopy = useCallback(() => {
        const selected = nodesRef.current.filter(n => n.selected);
        if (!selected.length) return;
        const minX = Math.min(...selected.map(n => n.position.x));
        const minY = Math.min(...selected.map(n => n.position.y));
        const copiedNodes = selected.map(node => ({
            ...cloneSnapshot([node], []).nodes[0],
            position: {
                x: node.position.x - minX,
                y: node.position.y - minY
            },
            selected: false
        }));
        clipboardRef.current = { nodes: copiedNodes, edges: [] };
        clipboardOriginRef.current = {x: minX, y: minY};
        pasteBumpRef.current = 0;
    }, []);

    const handlePaste = useCallback(() => {
        const clip = clipboardRef.current;
        const origin = clipboardOriginRef.current;
        if (!clip || !clip.nodes.length || !origin) return;
        pasteBumpRef.current += 1;
        const bump = 20 * pasteBumpRef.current;
        recordSnapshot();
        const clearSelection = (list: Node[]) => list.map(node => node.selected ? {...node, selected: false} : node);
        setLocalNodes(clearSelection);
        setRemoteNodes(clearSelection);

        const newNodes = clip.nodes.map(node => ({
            ...node,
            id: uuidv4(),
            position: {
                x: origin.x + node.position.x + bump,
                y: origin.y + node.position.y + bump
            },
            selected: true
        }));
        addNodes(newNodes);
    }, [recordSnapshot, addNodes, setLocalNodes, setRemoteNodes]);

    const onKeyDown = useCallback((e: KeyboardEvent) => {
        if (isEditableTarget(e.target)) return;
        const key = e.key.toLowerCase();
        const meta = e.metaKey || e.ctrlKey;

        if (meta && key === "z") {
            e.preventDefault();
            if (e.shiftKey) {
                redo();
            } else {
                undo();
            }
            return;
        }
        if (meta && key === "y") {
            e.preventDefault();
            redo();
            return;
        }
        if (meta && key === "c") {
            e.preventDefault();
            handleCopy();
            return;
        }
        if (meta && key === "v") {
            e.preventDefault();
            handlePaste();
            return;
        }
    }, [undo, redo, handleCopy, handlePaste]);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const listener = (e: KeyboardEvent) => onKeyDown(e);
        window.addEventListener("keydown", listener);
        return () => window.removeEventListener("keydown", listener);
    }, [onKeyDown]);

    return (
        <ReactFlow
            onlyRenderVisibleElements
            minZoom={0}
            onContextMenu={e => e.preventDefault()}
            onPaneMouseMove={onPaneMouseMoveHandler}
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}

            nodeTypes={nodeTypes}
        >
            {withCursors && <RemoteCursor />}
            {mode.type == "freehand" && <FreehandTool mode={mode} onChange={setMode}/>}
            {mode.type == "select" && <DragRectTool onMove={onSelectMove} />}
            {mode.type == "text" && <DragRectTool onConfirmed={onShapeTextConfirmed}/>}
            {mode.type == "shape" && <DragRectTool onConfirmed={onShapeConfirmed}/>}
            <Panel position="bottom-center">
                <ToolMenu mode={mode} onChange={setMode} />
            </Panel>
            <Background />
        </ReactFlow>
    );
}

export const NetCanvas = memo(function NetCanvasMemo(props: NetCanvasProps) {
    return (
        <ReactFlowProvider>
            <NetCanvasProvider>
                <Flow {...props}/>
            </NetCanvasProvider>
        </ReactFlowProvider>
    );
})
