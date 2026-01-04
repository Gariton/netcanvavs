import { NextResponse } from "next/server";
import { listDebugRooms } from "@/ws/debug_rooms";

export async function GET() {
    const data = await listDebugRooms();
    return NextResponse.json(data);
}
