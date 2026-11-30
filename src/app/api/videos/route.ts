import { NextResponse } from "next/server";
import { videos } from "@/content/site";
export function GET() { return NextResponse.json({ data: videos }); }
