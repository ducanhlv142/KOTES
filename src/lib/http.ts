import { ZodError, type ZodType, type z } from "zod";
import { auth } from "@/auth";
import { AIError } from "@/modules/ai/provider";

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

export const notFound = (what = "Không tìm thấy") => new HttpError(404, what);
export const forbidden = (what = "Không có quyền") => new HttpError(403, what);

/** Người dùng của request: token app (Authorization: Bearer kt_…) hoặc phiên đăng nhập web. */
export async function requireUserId(): Promise<string> {
  const { headers } = await import("next/headers");
  const authz = (await headers()).get("authorization");
  if (authz?.startsWith("Bearer ")) {
    const { userIdFromToken } = await import("@/modules/apps/tokens");
    const id = await userIdFromToken(authz.slice(7).trim());
    if (!id) throw new HttpError(401, "Token không hợp lệ hoặc đã bị thu hồi");
    return id;
  }
  const session = await auth();
  const id = session?.user?.id;
  if (!id) throw new HttpError(401, "Chưa đăng nhập");
  return id;
}

export async function readJson<S extends ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    throw new HttpError(400, "Body phải là JSON");
  }
  return schema.parse(body);
}

export function parseQuery<S extends ZodType>(req: Request, schema: S): z.infer<S> {
  return schema.parse(Object.fromEntries(new URL(req.url).searchParams));
}

/** Câu báo lỗi theo ngôn ngữ người gọi; không xác định được (test, ngoài request) thì giữ tiếng Việt. */
async function translator(): Promise<(m: string) => string> {
  const [{ getLocale }, { translateMessage }] = await Promise.all([
    import("@/i18n/server"),
    import("@/i18n/server-messages"),
  ]);
  const locale = await getLocale().catch(() => "vi" as const);
  return (m) => translateMessage(locale, m);
}

/** Bọc handler: chuyển HttpError/ZodError thành JSON lỗi thống nhất. */
export function handle<A extends unknown[]>(fn: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await fn(...args);
    } catch (err) {
      const say = await translator();
      if (err instanceof HttpError) {
        return Response.json(
          { error: say(err.message), details: err.details },
          { status: err.status },
        );
      }
      if (err instanceof AIError) {
        return Response.json({ error: say(err.message) }, { status: err.status });
      }
      if (err instanceof ZodError) {
        return Response.json(
          {
            error: say("Dữ liệu không hợp lệ"),
            details: err.issues.map((i) => ({ path: i.path.join("."), message: say(i.message) })),
          },
          { status: 400 },
        );
      }
      console.error(err);
      return Response.json({ error: say("Lỗi máy chủ") }, { status: 500 });
    }
  };
}
