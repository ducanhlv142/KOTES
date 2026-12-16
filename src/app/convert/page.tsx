import { ConvertTool } from "@/components/convert-tool";
import { getI18n, titleOf } from "@/i18n/server";

export const generateMetadata = titleOf("convert");

/** Trang tĩnh, tính hoàn toàn trên máy: dùng được cả khi offline. */
export default async function ConvertPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-2xl font-bold">{t.convert.title}</h1>
      <p className="mb-6 text-sm text-muted">{t.convert.intro}</p>
      <ConvertTool />
    </div>
  );
}
