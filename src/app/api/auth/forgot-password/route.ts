import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const identifier = String(body.identifier || "").trim();
    if (!identifier) {
      return NextResponse.json({ error: "Identifier is required." }, { status: 400 });
    }
    return NextResponse.json({
      ok: true,
      message: "If an account exists, reset instructions have been sent.",
    });
  } catch {
    return NextResponse.json({ error: "Failed to process request." }, { status: 500 });
  }
}
