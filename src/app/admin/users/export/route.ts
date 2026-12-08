import { NextResponse } from "next/server";
import { sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/dal/auth";
import { audit } from "@/lib/audit";

// Export CSV de la base clients, réservé aux administrateurs. Chaque export est journalisé.
// Une cellule qui commence par = + - @ est neutralisée : un tableur l'exécuterait comme une formule.
function cell(value: unknown): string {
  let s = value === null || value === undefined ? "" : value instanceof Date ? value.toISOString() : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

export async function GET(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") return new NextResponse(null, { status: 404 });
  const optInOnly = new URL(request.url).searchParams.get("optin") === "1";

  const rows = await db.execute<Record<string, unknown>>(sql`
    select u.email, u.first_name, u.age_range, u.country, u.exam_month, u.training_center, u.referral, u.dive_count, u.goal,
           u.locale, f.name as federation, l.tier, u.created_at, u.marketing_opt_in_at,
           exists (select 1 from orders o where o.user_id = u.id and o.status = 'paid') as paid
    from users u
    left join levels l on l.id = u.level_id
    left join federations f on f.id = l.federation_id
    where u.verified_at is not null and u.blocked = false and u.role <> 'admin'
      ${optInOnly ? sql`and u.marketing_opt_in_at is not null` : sql``}
    order by u.created_at desc
  `);
  const columns = ["email", "first_name", "age_range", "country", "exam_month", "training_center", "referral", "dive_count", "goal", "locale", "federation", "tier", "created_at", "marketing_opt_in_at", "paid"];
  const csv = [columns.join(","), ...rows.map((r) => columns.map((c) => cell(r[c])).join(","))].join("\r\n");
  await audit(admin.id, "users.exported", `${rows.length} lignes${optInOnly ? ", accord e-mail uniquement" : ""}`);

  return new NextResponse("﻿" + csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="okay-turtle-clients${optInOnly ? "-optin" : ""}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
