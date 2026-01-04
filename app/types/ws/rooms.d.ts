import { XYPosition } from "@xyflow/react";

export type SharedNode = {
    id: string;
    type: string;
    position: XYPosition;
    width?: number;
    height?: number;
    data: Record<string, unknown>;
}

export type SharedEdge = {
    id: string;
    source: string;
    target: string;
    type?: string;
    data: Record<string, unknown>;
}