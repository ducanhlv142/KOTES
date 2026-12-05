import { auth, signOut } from "@/auth";

export default async function DashboardPage() {
  const session = await auth();
  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-semibold">
        Xin chào, {session?.user?.name ?? session?.user?.email}
      </h1>
      <p className="mt-2 text-neutral-600">Trang chủ sẽ được xây ở Phase 4.</p>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/signin" });
        }}
        className="mt-6"
      >
        <button className="rounded-md border px-3 py-2">Đăng xuất</button>
      </form>
    </main>
  );
}
