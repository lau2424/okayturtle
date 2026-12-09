import type { ReactNode } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Fredoka, Nunito_Sans } from "next/font/google";
import "../globals.css";
import { requireAdmin } from "@/lib/dal/auth";
import { logoutAction } from "../actions";

const display = Fredoka({ subsets: ["latin"], weight: ["500", "600"], variable: "--font-display-latin", display: "swap" });
const body = Nunito_Sans({ subsets: ["latin"], variable: "--font-body-latin", display: "swap" });

export const metadata: Metadata = { title: "Admin · Okay Turtle", robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: ReactNode }) {
  await connection();
  // Tout non-administrateur reçoit une page 404.
  const admin = await requireAdmin();
  const links: [string, string][] = [
    ["/admin", "Signalements"], ["/admin/questions", "Questions"], ["/admin/formats", "Formats d'examen"],
    ["/admin/users", "Utilisateurs"], ["/admin/centers", "Centres"], ["/admin/sales", "Ventes"], ["/admin/journal", "Journal"],
  ];
  return (
    <html lang="fr" className={`${display.variable} ${body.variable}`}>
      <body className="min-h-dvh">
        <header className="bg-navy text-cream">
          <div className="shell flex flex-wrap items-center justify-between gap-3 py-3">
            <p className="font-display text-xl">Okay Turtle · Admin</p>
            <nav className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">
              {links.map(([href, label]) => (<Link key={href} href={href} className="underline underline-offset-4">{label}</Link>))}
            </nav>
            <form action={logoutAction} className="flex items-center gap-3 text-sm">
              <span dir="ltr">{admin.email}</span>
              <input type="hidden" name="lang" value="fr" />
              <button className="underline" type="submit">Déconnexion</button>
            </form>
          </div>
        </header>
        <main className="shell py-6 stack-lg">{children}</main>
      </body>
    </html>
  );
}
