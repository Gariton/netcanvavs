import { WebSocketProvider } from "@/components/WebSocketProvider";
import { ReactNode } from "react";

export default function RoomLayout({
    children
}: {children: ReactNode}) {
    return (
        <WebSocketProvider>
            {children}
        </WebSocketProvider>
    );
}