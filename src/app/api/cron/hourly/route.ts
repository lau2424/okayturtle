import { NextResponse } from "next/server";
import { cronAuthorized, runHourlyTasks } from "@/lib/scheduled";

// Appelée chaque heure par le service « cron » de docker-compose.yml, sur le réseau interne.
// nginx refuse ce chemin depuis l'extérieur ; le secret protège en plus.
export async function POST(request: Request) {
  if (!cronAuthorized(request.headers.get("authorization"))) return new NextResponse(null, { status: 404 });
  try {
    await runHourlyTasks();
  } catch {
    console.error("[cron] échec des tâches de l'heure");
    return new NextResponse(null, { status: 500 });
  }
  return new NextResponse(null, { status: 204 });
}
