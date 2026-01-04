import { memo } from "react";
import { Shape, ShapeCommonData } from "../Shape";
import { Node, NodeProps } from "@xyflow/react";

import "./styles.css";

export const FreehandNode = memo(function FreehandNodeMemo({
    id,
    data,
    width,
    height,
    selected
}: NodeProps<Node<ShapeCommonData & {
    d: string;
    fill: string;
}>>) {
    return (
        <Shape
            id={id}
            selected={selected}
            data={data}
        >
            <svg
                width={width}
                height={height}
                style={{pointerEvents: selected ? "auto" : "none"}}
            >
                <path
                    d={data.d}
                    fill={data.fill}
                    style={{
                        cursor: "pointer",
                        pointerEvents: "visiblePainted"
                    }}
                    stroke={data.stroke ?? undefined}
                    strokeWidth={data.strokeWidth ?? 3}
                />
            </svg>
        </Shape>
    );
})