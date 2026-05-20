import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";

const configPath = path.join(process.cwd(), "votingConfig.json");

export async function GET() {
  try {
    const data = await fs.readFile(configPath, "utf-8");
    return NextResponse.json(JSON.parse(data));
  } catch (error) {
    // Return empty if file doesn't exist
    return NextResponse.json({ electionDate: "" });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    await fs.writeFile(configPath, JSON.stringify(body), "utf-8");
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
