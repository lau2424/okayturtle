import { pageContext, type LangParams } from "@/lib/page";
import { requireUser } from "@/lib/dal/auth";
import { getProfile, profileLabels } from "@/lib/dal/profile";
import { countryOptions } from "@/lib/profile";
import { ProfileForm } from "@/components/ProfileForm";
import { Turtle } from "@/components/Turtle";

export default async function WelcomePage({ params }: LangParams) {
  const { lang, t } = await pageContext(params);
  const user = await requireUser(lang);
  const values = await getProfile(user);
  return (
    <section className="shell narrow pt-4">
      <div className="card stack">
        <div className="flex items-center gap-4">
          <Turtle mood="happy" className="w-24 flex-none" />
          <div>
            <h1 className="text-3xl">{t.profile.welcomeTitle}</h1>
            <p>{t.profile.welcomeIntro}</p>
          </div>
        </div>
        <ProfileForm lang={lang} mode="welcome" values={values} countries={countryOptions(lang)} l={profileLabels(t, "welcome")} />
      </div>
    </section>
  );
}
