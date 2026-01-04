import { ActionIcon, Card, Divider, Group, Stack, Tooltip } from "@mantine/core";
import { IconCube, IconHandStop, IconPencil, IconPointer, IconTextRecognition } from "@tabler/icons-react";
import { memo, ReactNode, useMemo } from "react";
import { Mode, ModeMap } from "..";
import { ShapeMenu } from "./ShapeMenu";

type ToolItemProps = {
    id: keyof ModeMap;
    label: string;
    icon: ReactNode;
    onClick?: (id: keyof ModeMap) => void;
    active?: boolean;
}
const ToolItem = ({
    id,
    label,
    icon,
    onClick = () => {},
    active = false
}: ToolItemProps) => {
    return (
        <Tooltip
            label={label}
            transitionProps={{transition: "pop"}}
            withArrow
        >
            <ActionIcon
                onClick={() => onClick(id)}
                variant="transparent"
                color={active ? "var(--mantine-primary-color-filled)" : "dark"}
            >
                {icon}
            </ActionIcon>
        </Tooltip>
    );
}

type ToolMenuProps = {
    mode: Mode;
    onChange: (mode: Mode) => void;
};

export const ToolMenu = memo(function ToolMenuMemo({ mode, onChange }: ToolMenuProps) {

    const items: ({id: keyof ModeMap; label: string; icon: ReactNode} | "Divider")[] = useMemo(() => [
        {id: "move", label: "移動", icon: <IconHandStop />},
        {id: "select", label: "選択", icon: <IconPointer />},
        "Divider",
        {id: "freehand", label: "フリーハンド", icon: <IconPencil />},
        {id: "text", label: "テキスト", icon: <IconTextRecognition />},
        {id: "shape", label: "図形", icon: <IconCube />}
    ], []);

    return (
        <Stack
            gap="sm"
        >
            <div style={{display: "flex", justifyContent: "center"}}>
                {mode.type === "shape" && (
                    <ShapeMenu
                        mode={mode as Mode<"shape">}
                        setMode={(next) => onChange(next)}
                    />
                )}
            </div>
            <Card
                withBorder
                radius="xl"
                px="lg"
            >
                <Group wrap="nowrap">
                    {items.map((item, i) => 
                        item == "Divider"
                            ? <Divider
                                key={`divider_${i}`}
                                orientation="vertical"
                            />
                            : <ToolItem
                                key={String(item.id)}
                                {...item}
                                active={mode.type===item.id}
                                onClick={(type) => {
                                    onChange({
                                        type,
                                        options: {}
                                    })
                                }}
                            />
                    )}
                </Group>
            </Card>
        </Stack>
    );
})
