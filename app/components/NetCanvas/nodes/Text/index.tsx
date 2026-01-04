import { Node, NodeProps } from "@xyflow/react";
import { memo, useRef, useState } from "react";
import { Shape, ShapeCommonData } from "../Shape";
import { Box, Group, Overlay, ThemeIcon } from "@mantine/core";

import classes from "./styles.module.css";
import { IconLock, IconPencil } from "@tabler/icons-react";

export const TextNode = memo(function TextNodeMode({
    id,
    data,
    selected
}: NodeProps<Node<ShapeCommonData & {
    content: string;
}>>) {
    const [editable, setEditable] = useState(false);
    const ref = useRef<HTMLTextAreaElement|null>(null);
    return (
        <Shape
            id={id}
            selected={selected}
            data={data}
        >
            <Box
                w="100%"
                h="100%"
                style={{
                    position: "relative"
                }}
            >
                <textarea
                    className={classes.textarea}
                    style={{
                        background: data.fill ?? "transparent",
                        border: data.stroke ? `${data.strokeWidth}px solid ${data.stroke}` : "none"
                    }}
                    ref={ref}
                    onBlur={() => setEditable(false)}
                    readOnly={!editable}
                />
                {selected && (
                    <Group
                        style={{
                            position: "absolute",
                            top: 0,
                            right: 0
                        }}
                        p="xs"
                    >
                        <ThemeIcon
                            radius="xl"
                            size="sm"
                            color="gray"
                            variant="light"
                        >
                            {editable
                                ? <IconPencil size="1em"/>
                                : <IconLock size="1em"/>
                            }
                        </ThemeIcon>
                    </Group>
                )}
                {(selected && !editable) && (
                    <Overlay
                        opacity={0}
                        onDoubleClick={() => setEditable(true)}
                    />
                )}
            </Box>
        </Shape>
    );
})