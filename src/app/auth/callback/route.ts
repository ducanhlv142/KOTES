/**
 * GET — ChatGPT chỉ trả về http://127.0.0.1. Người dùng thường mở KOTES bằng "localhost", hai tên này
 * trình duyệt coi là hai trang khác nhau nên cookie không theo sang. Chuyển lại đúng tên đang mở.
 */
export function GET(req: Request) {
  const url = new URL(req.url);
  const host = url.searchParams.get("state")?.startsWith("i") ? "127.0.0.1" : "localhost";
  const port = (req.headers.get("host") ?? "").match(/:(\d+)$/)?.[1];
  const q = new URLSearchParams();
  for (const k of ["code", "state", "client_id", "error"]) {
    const v = url.searchParams.get(k);
    if (v) q.set(k, v);
  }
  const location = `http://${host}${port ? `:${port}` : ""}/api/ai/connect/chatgpt/callback?${q}`;
  return new Response(null, { status: 303, headers: { location } });
}
