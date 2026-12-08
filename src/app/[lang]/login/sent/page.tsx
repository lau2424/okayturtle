import { pageContext, type LangParams } from "@/lib/page";
import { Turtle } from "@/components/Turtle";

export default async function SentPage({ params }: LangParams) {
  const { t } = await pageContext(params);
  return (
    <section className="shell narrow pt-6">
      <div className="card card-sky stack text-center">
        <Turtle mood="happy" className="w-36 mx-auto bob" />
        <h1 className="text-3xl">{t.login.sentTitle}</h1>
        <p>{t.login.sentBody}</p>
      </div>
    </section>
  );
}
