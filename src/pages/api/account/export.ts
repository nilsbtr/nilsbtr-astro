import type { APIRoute } from "astro";

import { siteConfig } from "@/config/site";
import { collectAccountData } from "@/features/profile/server/export";
import { getSession } from "@/server/session";

export const prerender = false;

/** Hands the signed-in user a JSON file with everything stored about them. */
export const GET: APIRoute = async ({ request }) => {
  const session = await getSession(request.headers);
  if (!session) {
    return Response.json({ error: "Sign in to download your data." }, { status: 401 });
  }

  const data = await collectAccountData(session.user.id);
  if (!data) return Response.json({ error: "Account not found." }, { status: 404 });

  const filename = `${siteConfig.handle}-account-data-${data.exportedAt.slice(0, 10)}.json`;

  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
};
