import { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { Shape, ShapeCommonData } from "../Shape";

export const CircleNode = memo(function CircleNodeMemo({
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
                    borderRadius: "50%",
                    background: data.fill ?? "transparent",
                    border: data.stroke ? `${data.strokeWidth}px solid ${data.stroke}` : undefined,
                    display: "grid",
                    placeItems: "center"
                }}
            />
        </Shape>
    );
})