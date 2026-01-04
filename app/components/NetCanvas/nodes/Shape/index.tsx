import { Node, NodeProps, NodeResizer } from "@xyflow/react";
import { memo, ReactNode } from "react";

export type ShapeCommonData = {
    fill?: null | string;
    stroke?: null | string;
    strokeWidth?: null | number;
}

type ShapeProps = Pick<NodeProps<Node<ShapeCommonData>>, "selected" | "id" | "data"> & {children: ReactNode}

export const Shape = memo(function ShapeMemo({
    selected = false,
    children
}: ShapeProps) {
    return (
        <>
            <NodeResizer
                isVisible={selected}
                color="var(--mantine-primary-color-filled)"
            />
            <div
                style={{
                    position: "relative",
                    width: "100%",
                    height: "100%"
                }}
            >
                {/* 回転実装予定 */}
                <div
                    style={{
                        width: "100%",
                        height: "100%"
                    }}
                >
                    {children}
                </div>
            </div>
        </>
    );
})
