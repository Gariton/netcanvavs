import { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { Shape, ShapeCommonData } from "../Shape";

export const StarNode = memo(function StarNodeMemo({
    id,
    data,
    width,
    height,
    selected
}: NodeProps<Node<ShapeCommonData>>) {
    return (
        <Shape
            id={id}
            selected={selected}
            data={data}
        >
            <div
                style={{
                    width,
                    height,
                    background: data.fill ?? "transparent",
                    border: data.stroke ? `${data.strokeWidth}px solid ${data.stroke}` : undefined,
                    display: "grid",
                    placeItems: "center",
                    clipPath: "polygon(50% 0, 61% 35%, 100% 35%, 68% 57%, 79% 100%, 50% 70%, 21% 100%, 32% 57%, 0 35%, 39% 35%)"
                }}
            />
        </Shape>
    );
})