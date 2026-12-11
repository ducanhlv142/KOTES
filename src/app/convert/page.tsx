import { ConvertTool } from "@/components/convert-tool";

export const metadata = { title: "Đổi ngày âm dương" };

/** Trang tĩnh, tính hoàn toàn trên máy: dùng được cả khi offline. */
export default function ConvertPage() {
  return (
    <div className="mx-auto max-w-xl">
      <h1 className="mb-1 text-2xl font-bold">Đổi ngày âm dương</h1>
      <p className="mb-6 text-sm text-muted">
        Tính theo giờ Việt Nam (UTC+7), hỗ trợ năm 1900–2100.
      </p>
      <ConvertTool />
    </div>
  );
}
