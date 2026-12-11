import { AppNav } from "@/components/app-nav";

export function Shell({
  children,
  divination,
}: {
  children: React.ReactNode;
  divination?: boolean;
}) {
  return (
    <>
      <AppNav divination={divination} />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 pt-4 pb-28 md:px-6 md:pt-8 md:pb-12">
        {children}
      </main>
    </>
  );
}
