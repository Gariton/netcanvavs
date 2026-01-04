import { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { Shape, ShapeCommonData } from "../Shape";

export const TriangleNode = memo(function TriangleNodeMemo({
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
                    clipPath: "polygon(50% 0, 100% 100%, 0 100%)"
                }}
            />
        </Shape>
    );
})