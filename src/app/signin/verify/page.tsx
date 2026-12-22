// Trang xác nhận đăng nhập: link trong email trỏ tới đây, phải bấm nút mới dùng link.
// Trình duyệt hay ứng dụng email tải trước trang để xem thử thì link vẫn còn nguyên.

import Link from "next/link";
import { headers } from "next/headers";
import { BrandLogo } from "@/components/brand-mark";
import { getI18n } from "@/i18n/server";
import { callbackTarget } from "@/lib/signin-link";

export const metadata = { robots: { index: false } };

export default async function VerifyPage({
  searchParams,
}: {
  searchParams: Promise<{ u?: string | string[] }>;
}) {
  const { t } = await getI18n();
  const { u } = await searchParams;
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const target = typeof u === "string" ? callbackTarget(u, `${proto}://${host}`) : null;
  const url = target ? new URL(target) : null;
  const email = url?.searchParams.get("email");

  return (
    <main className="safe-page mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center gap-6 px-6 py-12">
      <BrandLogo height={40} className="h-10 w-auto self-start" />
      {url ? (
        <>
          <div>
            <h1 className="text-2xl font-bold">{t.signin.verifyTitle}</h1>
            {email ? <p className="mt-2 wrap-anywhere text-muted">{email}</p> : null}
          </div>
          {/* Form GET: trình quét link không tự gửi form nên link chỉ được dùng khi người bấm. */}
          <form action={url.pathname} method="get">
            {[...url.searchParams].map(([k, v]) => (
              <input key={k} type="hidden" name={k} value={v} />
            ))}
            <button className="btn-primary w-full rounded-lg px-4 py-3 text-lg font-semibold text-white">
              {t.signin.verifyButton}
            </button>
          </form>
          <p className="text-sm text-muted">{t.signin.verifyHint}</p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold">{t.signin.verifyInvalid}</h1>
          <Link
            href="/signin"
            className="btn-primary rounded-lg px-4 py-3 text-center font-semibold text-white"
          >
            {t.signin.newLink}
          </Link>
        </>
      )}
    </main>
  );
}
