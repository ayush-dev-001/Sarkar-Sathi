// Webhook endpoint for ElevenLabs agent tools: POST /api/tools/<tool_name>
// Body = the tool's parameters. Protected by a shared secret header when TOOLS_SECRET is set.
import { NextResponse } from "next/server";
import { runTool, TOOLS } from "@/lib/tools";

export async function POST(req: Request, { params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  const secret = process.env.TOOLS_SECRET;
  if (secret && req.headers.get("x-tool-secret") !== secret) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!TOOLS[tool]) return NextResponse.json({ error: `unknown tool ${tool}` }, { status: 404 });
  let args: Record<string, unknown> = {};
  try {
    args = await req.json();
  } catch {
    /* empty body is fine for tools with no required args */
  }
  return NextResponse.json(runTool(tool, args));
}
