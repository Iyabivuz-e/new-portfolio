import { NextResponse } from "next/server";
import { events } from "@/content/site";
export function GET() { return NextResponse.json({ data: events }); }
