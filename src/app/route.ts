import { readFile } from "node:fs/promises";
import { join } from "node:path";

// Serve the standalone DAW page at build time, outside the recording studio layout.
export const dynamic = "force-static";

export async function GET() {
  const html = await readFile(join(process.cwd(), "src/app/landing.html"), "utf8");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
