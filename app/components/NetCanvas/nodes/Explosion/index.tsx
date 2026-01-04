import { Node, NodeProps } from "@xyflow/react";
import { memo } from "react";
import { Shape, ShapeCommonData } from "../Shape";

export const ExplosionNode = memo(function ExplosionNodeMemo({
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
                    clipPath: "polygon(50% 0%, 63% 18%, 85% 6%, 76% 31%, 100% 32%, 79% 50%, 100% 68%, 76% 69%, 86% 94%, 63% 82%, 50% 100%, 37% 82%, 14% 94%, 24% 69%, 0% 68%, 21% 50%, 0% 32%, 24% 31%, 14% 6%, 37% 18%)"
                }}
            />
        </Shape>
    );
})
