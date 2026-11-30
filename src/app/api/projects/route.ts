import { NextResponse } from "next/server";
import { projects } from "@/content/site";
export function GET() { return NextResponse.json({ data: projects }); }
