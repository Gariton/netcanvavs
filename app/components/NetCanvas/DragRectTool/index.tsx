import { Dimensions, useReactFlow, XYPosition } from "@xyflow/react";
import { PointerEvent, PointerEventHandler, useCallback, useMemo, useState } from "react";
import classes from "./styles.module.css";

const getPoint = (e: PointerEvent<HTMLDivElement>) => {
    const bounds = (e.currentTarget as HTMLElement).getBoundingClientRect();
    const point = {
        x: e.clientX - bounds.left,
        y: e.clientY - bounds.top
    }
    return point;
}

const getPosition = (start: XYPosition, end: XYPosition) => {
    return {
        x: Math.min(start.x, end.x),
        y: Math.min(start.y, end.y)
    }
}

const getDimensions = (start: XYPosition, end: XYPosition, zoom: number = 1) => {
    return {
        width: Math.abs(end.x - start.x) / zoom,
        height: Math.abs(end.y - start.y) / zoom
    }
}

const noop = () => {};

type DragRectToolProps = {
    onConfirmed?: (position: XYPosition, dimensions: Dimensions) => void;
    onMove?: (position: XYPosition, dimensions: Dimensions) => void;
}

export const DragRectTool = ({
    onConfirmed = noop,
    onMove
}: DragRectToolProps) => {
    const [start, setStart] = useState<XYPosition | null>(null);
    const [end, setEnd] = useState<XYPosition | null>(null);

    const { getViewport } = useReactFlow();

    const toViewportRect = useCallback((from: XYPosition, to: XYPosition) => {
        const viewport = getViewport();
        const pos = getPosition(from, to);
        return {
            position: {
                x: (pos.x - viewport.x) / viewport.zoom,
                y: (pos.y - viewport.y) / viewport.zoom
            },
            dimensions: getDimensions(from, to, viewport.zoom)
        };
    }, [getViewport]);

    const onPointerDown: PointerEventHandler<HTMLDivElement> = useCallback((e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        const point = getPoint(e);
        setStart(point);
    }, []);

    const onPointerMove: PointerEventHandler<HTMLDivElement> = useCallback((e) => {
        if (e.buttons !== 1 || !start) return;
        const point = getPoint(e);
        setEnd(point);
        if (!onMove) return;
        const rect = toViewportRect(start, point);
        onMove(rect.position, rect.dimensions);
    }, [start, onMove, toViewportRect]);

    const onPointerUp = useCallback(() => {
        if (!start || !end) return;
        const rect = toViewportRect(start, end);
        onMove?.(rect.position, rect.dimensions);

        onConfirmed(rect.position, rect.dimensions);

        setStart(null);
        setEnd(null);
    }, [start, end, onMove, onConfirmed, toViewportRect]);

    const rect = useMemo(() => {
        if (start && end) {
            const position = getPosition(start, end);
            const dimensions = getDimensions(start, end);
            return {
                position,
                dimensions
            }
        } else {
            return null;
        }
    }, [start, end]);

    return (
        <div
            className={`nopan nodrag ${classes.toolOverlay}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
        >
            {rect && <div
                className={classes.rectanglePreview}
                style={{
                    ...rect.dimensions,
                    transform: `translate(${rect.position.x}px, ${rect.position.y}px)`,
                }}
            />}
        </div>
    );
}
