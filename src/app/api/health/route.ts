import { db } from "@/lib/db";

/** Kiểm tra sống cho Docker/healthcheck/E2E: app chạy và nối được CSDL. */
export async function GET() {
  try {
    await db.$queryRawUnsafe("SELECT 1");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
