import { pageContext } from "@/lib/page";
import { verifyAction } from "../../../actions";
import { Turtle } from "@/components/Turtle";

// Le lien ne connecte pas à l'ouverture : il faut confirmer.
// Les analyseurs de liens des messageries ne peuvent donc pas consommer le jeton.
export default async function VerifyPage({ params, searchParams }: { params: Promise<{ lang: string }>; searchParams: Promise<{ token?: string }> }) {
  const { lang, t } = await pageContext(params);
  const { token } = await searchParams;
  return (
    <section className="shell narrow pt-6">
      <form action={verifyAction} className="card stack text-center">
        <Turtle mood="wave" className="w-36 mx-auto" />
        <h1 className="text-3xl">{t.login.verifyTitle}</h1>
        <p>{t.login.verifyBody}</p>
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="token" value={typeof token === "string" ? token.slice(0, 100) : ""} />
        <button className="btn btn-primary" type="submit">{t.login.verifyCta}</button>
      </form>
    </section>
  );
}
