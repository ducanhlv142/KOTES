import { headers } from "next/headers";
import { handle } from "@/lib/http";
import { revokeToken } from "@/modules/apps/tokens";

/** POST — app đăng xuất: thu hồi chính token đang dùng. */
export const POST = handle(async () => {
  const authz = (await headers()).get("authorization");
  if (authz?.startsWith("Bearer ")) await revokeToken(authz.slice(7).trim());
  return new Response(null, { status: 204 });
});
