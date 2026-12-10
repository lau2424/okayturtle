import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { pageContext } from "@/lib/page";
import { getCurrentUser } from "@/lib/dal/auth";
import { LoginForm } from "@/components/LoginForm";
import { Turtle } from "@/components/Turtle";

export async function generateMetadata({ params }: { params: Promise<{ lang: string }> }): Promise<Metadata> {
  const { t } = await pageContext(params);
  // Formulaire sans contenu propre : explorable, mais pas indexé.
  return { title: t.nav.login, robots: { index: false, follow: true } };
}

export default async function LoginPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ e?: string }> }) {
  const { lang, t } = await pageContext(params);
  if (await getCurrentUser()) redirect(`/${lang}/dashboard`);
  const { e } = await searchParams;
  return (
    <section className="shell narrow pt-6">
      <div className="card stack">
        <Turtle mood="think" className="w-28" />
        <h1 className="text-3xl">{t.login.title}</h1>
        <p className="muted">{t.login.hint}</p>
        {e === "invalid" && <p className="notice notice-warn" role="alert">{t.login.invalid}</p>}
        <LoginForm lang={lang} labels={{ email: t.login.email, submit: t.login.submit, invalid: t.errors.generic, limited: t.login.rateLimited }} />
      </div>
    </section>
  );
}
