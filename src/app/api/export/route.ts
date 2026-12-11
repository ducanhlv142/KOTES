import { handle, requireUserId } from "@/lib/http";
import { listEvents, toInput } from "@/modules/events/service";
import { eventsToCsv } from "@/modules/interop/transfer";
import { eventInputSchema } from "@/modules/events/schema";

/** GET ?format=json|csv — tải toàn bộ sự kiện người dùng thấy được. */
export const GET = handle(async (req: Request) => {
  const userId = await requireUserId();
  const format = new URL(req.url).searchParams.get("format") === "csv" ? "csv" : "json";
  const events = (await listEvents(userId)).map((e) => eventInputSchema.parse(toInput(e)));
  const date = new Date().toISOString().slice(0, 10);
  if (format === "csv") {
    return new Response(eventsToCsv(events), {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="kotes-${date}.csv"`,
      },
    });
  }
  return new Response(
    JSON.stringify(
      { format: "kotes", version: 1, exportedAt: new Date().toISOString(), events },
      null,
      2,
    ),
    {
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="kotes-${date}.json"`,
      },
    },
  );
});
