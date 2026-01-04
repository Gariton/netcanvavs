import { useViewport, XYPosition } from "@xyflow/react";
import { memo, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useNetCanvasCursors } from "../provider";
import { Badge, Group, ThemeIcon } from "@mantine/core";
import { IconPointerFilled } from "@tabler/icons-react";

export const RemoteCursor = memo(function RemoteCursorMemo () {
    const [size, setSize] = useState<{width: number; height: number}>({width: 0, height: 0});
    const divRef = useRef<HTMLDivElement | null>(null);
    const { x: vx, y: vy, zoom } = useViewport();
    const { cursors } = useNetCanvasCursors();

    useLayoutEffect(() => {
        const el = divRef.current;
        if (!el) return;
        const update = () => {
            const rect = el.getBoundingClientRect();
            setSize(prev =>
                prev.width === rect.width && prev.height === rect.height
                    ? prev
                    : { width: rect.width, height: rect.height }
            );
        };
        update();

        const ro = new ResizeObserver(update);
        ro.observe(el);

        return () => {
            ro.disconnect();
        }
    }, []);

    const visibleCursors = useMemo(() => {
        if (!size.width || !size.height) return [];
        return Object.entries(cursors)
            .map(([uid, cursor]) => {
                const left = cursor.x * zoom + vx;
                const top = cursor.y * zoom + vy;
                const inView = left >= 0 && top >= 0 && left <= size.width && top <= size.height;
                return { uid, cursor, left, top, inView };
            })
            .filter(({ inView }) => inView);
    }, [cursors, size.width, size.height, vx, vy, zoom]);

    return (
        <div
            ref={divRef}
            style={{
                width: "100%",
                height: "100%",
                position: "absolute",
                top: 0,
                left: 0,
                pointerEvents: "none",
                overflow: "hidden",
                zIndex: 2,
                opacity: 0.8
            }}
        >
            {visibleCursors.map(({ uid, left, top }) => (
                <Cursor
                    key={uid}
                    x={left}
                    y={top}
                />
            ))}
        </div>
    );
});

const Cursor = memo(function CursorMemo({
    x,
    y
}: XYPosition) {
    return (
        <Group
            style={{
                position: "absolute",
                top: y,
                left: x,
                transition: "0.3s all",
                pointerEvents: "none"
            }}
            gap={5}
            wrap="nowrap"
        >
            <ThemeIcon
                variant="transparent"
                color="var(--mantine-primary-color-filled)"
            >
                <IconPointerFilled
                    size="1.3em"
                    stroke={1.0}
                />
            </ThemeIcon>
            <Badge
                size="sm"
                color="teal"
                variant="light"
            >
                username
            </Badge>
        </Group>
    )
})
