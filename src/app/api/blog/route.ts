import { NextResponse } from "next/server";
import { blogPosts } from "@/content/site";
export function GET() { return NextResponse.json({ data: blogPosts }); }
