'use client';

import { NetCanvas } from "@/components/NetCanvas";
import React from "react";

type Props = {
    params: Promise<{
        roomId: string
    }>
}

export default function RoomPage({ params }: Props) {
    const {roomId} = React.use(params);

    return (
        <div
            style={{
                width: "100svw",
                height: "100svh"
            }}
        >
            <NetCanvas
                roomId={roomId}
            />
        </div>
    );
}