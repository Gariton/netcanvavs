import { ActionIcon, Card, Group, Tooltip } from "@mantine/core";
import { IconCircle, IconSquare, IconStar, IconTriangle, IconSparkles } from "@tabler/icons-react";
import { Mode } from "..";
import { ReactNode } from "react";

type ShapeMenuProps = {
    mode: Mode<"shape">;
    setMode: (mode: Mode<"shape">) => void;
}

export const ShapeMenu = ({
    mode,
    setMode
}: ShapeMenuProps) => {

    const shapes: {id: Mode<"shape">["options"]["shape"]; label: string; icon: ReactNode}[] = [
        {id: "circle", label: "丸", icon: <IconCircle />},
        {id: "triangle", label: "三角", icon: <IconTriangle />},
        {id: "square", label: "四角", icon: <IconSquare />},
        {id: "star", label: "星", icon: <IconStar />},
        {id: "explosion", label: "爆発", icon: <IconSparkles />},
    ]

    return (
        <Card
            withBorder
            radius="xl"
            px="lg"
        >
            <Group
                justify="space-between"
                wrap="nowrap"
            >
                {shapes.map(shape => {
                    const shapeType = mode.options.shape ?? "circle";
                    return (
                        <Tooltip
                            key={shape.id}
                            label={shape.label}
                            withArrow
                            transitionProps={{transition: "pop"}}
                        >
                            <ActionIcon
                                variant="transparent"
                                color={shapeType === shape.id ? "var(--mantine-primary-color-filled)" : "dark"}
                                onClick={() => setMode({type: "shape", options: {shape: shape.id}})}
                            >
                                {shape.icon}
                            </ActionIcon>
                        </Tooltip>
                    )
                })}
            </Group>
        </Card>
    );
}
