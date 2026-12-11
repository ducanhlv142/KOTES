import { handle, readJson, requireUserId } from "@/lib/http";
import { eventInputSchema } from "@/modules/events/schema";
import { createEvent, listEvents } from "@/modules/events/service";

export const GET = handle(async () => {
  const userId = await requireUserId();
  return Response.json({ events: await listEvents(userId) });
});

export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const input = await readJson(req, eventInputSchema);
  return Response.json({ event: await createEvent(userId, input) }, { status: 201 });
});
