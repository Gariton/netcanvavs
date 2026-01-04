import { useReactFlow, XYPosition } from "@xyflow/react"
import { PointerEventHandler, useCallback, useMemo, useState } from "react"
import { Mode } from "..";
import getStroke from "perfect-freehand";
import { v4 as uuidv4 } from "uuid";

import classes from "./styles.module.css";

type FreehandToolProps = {
    mode: Mode;
    onChange: (mode: Mode) => void;
};

function getSvgPathFromStroke(stroke: number[][]) {
    if (!stroke.length) return "";
    const d = stroke.reduce(
        (acc, [x0, y0], i, arr) => {
            const [x1, y1] = arr[(i + 1) % arr.length]
            acc.push(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2)
            return acc
        },
        ["M", ...stroke[0], "Q"]
    )
    d.push("Z");
    return d.join(" ");
}

export const FreehandTool = ({
    mode
}: FreehandToolProps) => {
    const [start, setStart] = useState<XYPosition | null>(null);
    const [end, setEnd] = useState<XYPosition | null>(null);
    const [points, setPoints] = useState<number[][]>([]);
    const {addNodes, getViewport} = useReactFlow();

    const onPointerDown: PointerEventHandler<HTMLOrSVGElement> = useCallback(e => {
        (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
        const bounds = (e.currentTarget as HTMLElement).getBoundingClientRect();
        setPoints([[e.clientX - bounds.left, e.clientY - bounds.top, e.pressure]]);
        setStart({x: e.clientX - bounds.left, y: e.clientY - bounds.top});
    }, []);

    const onPointerMove: PointerEventHandler<HTMLOrSVGElement> = useCallback((e) => {
        if (e.buttons !== 1) return;
        const bounds = (e.currentTarget as HTMLElement).getBoundingClientRect();
        const point = {x: e.clientX - bounds.left, y: e.clientY - bounds.top};
        setEnd(point);
        setPoints(ps => [...ps, [e.clientX - bounds.left, e.clientY - bounds.top, e.pressure]]);
    }, []);

    const onPointerUp = useCallback(() => {
        if (!start || !end) return;
        const options = mode.options as Mode<"freehand">["options"];
        const size = options.size ?? 14;
        const pressure = options.pen == "brush";
        const color = options.color ?? "#000";
        const viewport = getViewport();

        const flowPoints = points.map(([x,y,p]) => {
            return [
                (x - viewport.x) / viewport.zoom,
                (y - viewport.y) / viewport.zoom,
                p
            ];
        });

        let minX = Infinity;
        let minY = Infinity;
        let maxX = -Infinity;
        let maxY = -Infinity;

        for (const [x, y] of flowPoints) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
        }

        const localPoints = flowPoints.map(([x, y, p]) => [
            x - minX + size,
            y - minY + size,
            p
        ]);

            const stroke = getStroke(localPoints, {
                size,
                thinning: 0.8,
                smoothing: 0.5,
                streamline: 0.5,
                simulatePressure: pressure
            });
            const pathD = getSvgPathFromStroke(stroke);

            const width = (maxX - minX) + size * 2;
            const height = (maxY - minY) + size * 2;

            addNodes({
                id: uuidv4(),
                type: "freehand",
                position: {x: minX - size, y: minY - size},
                data: {
                    d: pathD,
                    fill: color,
                },
                width,
                height,
                ariaRole: "group"
            });
        setPoints([]);
        setStart(null);
        setEnd(null);
    }, [points, start, end, getViewport, addNodes, mode.options]);

    const writingStroke = useMemo(() => {
        const options = mode.options as Mode<"freehand">["options"];
        const size = options.size ?? 14;
        const pressure = options.pen == "brush";
        const color = options.color ?? "#000";
        return {
            stroke: getStroke(points, {
                size: size * getViewport().zoom,
                thinning: 0.8,
                smoothing: 0.5,
                streamline: 0.5,
                simulatePressure: pressure
            }),
            fill: color
        }
    }, [points, getViewport, mode.options]);

    return (
        <svg
            className={`nopan nodrag ${classes.toolOverlay}`}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
        >
            {points && <path
                d={getSvgPathFromStroke(writingStroke.stroke)}
                fill={writingStroke.fill}
            />}
        </svg>
    );
}