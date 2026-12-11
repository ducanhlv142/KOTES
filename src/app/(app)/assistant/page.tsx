import Link from "next/link";
import { currentUser } from "@/lib/session";
import { AssistantChat } from "@/components/assistant-chat";

export const metadata = { title: "Trợ lý" };

export default async function AssistantPage() {
  const user = await currentUser();
  return (
    <div className="mx-auto flex max-w-2xl flex-col">
      <h1 className="mb-1 text-2xl font-bold">Trợ lý</h1>
      <p className="mb-6 text-sm text-muted">
        Hỏi về lịch của bạn, đổi ngày âm dương, phong tục cúng giỗ, lễ Tết.
      </p>
      {user.ai ? (
        <AssistantChat />
      ) : (
        <p className="rounded-xl bg-surface p-5 text-sm">
          Trợ lý AI đang tắt. Bật lại trong{" "}
          <Link href="/settings" className="text-son underline underline-offset-4">
            Cài đặt
          </Link>{" "}
          (máy chủ cũng cần cấu hình ANTHROPIC_API_KEY).
        </p>
      )}
    </div>
  );
}
