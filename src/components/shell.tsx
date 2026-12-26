import { AppNav, type NavFlags } from "@/components/app-nav";

export function Shell({
  children,
  flags,
  today,
  footer,
}: {
  children: React.ReactNode;
  flags: NavFlags;
  today: { solar: string; lunar: string };
  footer?: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh flex-1">
      <AppNav flags={flags} today={today} footer={footer} />
      <main className="mx-auto w-full max-w-5xl min-w-0 flex-1 px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-28 has-[.tree-wide]:max-w-none md:px-8 md:pt-8 md:pb-12">
        {children}
      </main>
    </div>
  );
}
