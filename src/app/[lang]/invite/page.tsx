import type { Metadata } from "next";
import Link from "next/link";
import { pageContext } from "@/lib/page";
import { getCurrentUser } from "@/lib/dal/auth";
import { getInvitationByPublicId, getInvitationByToken, type InvitationView } from "@/lib/dal/center-invitations";
import { activateInviteAction, inviteLoginAction } from "../../invite-actions";
import { logoutAction } from "../../actions";
import { fill as fillText } from "@/lib/fill";
import { Turtle } from "@/components/Turtle";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Page d'une invitation (écrans E2 à E6 de docs/21). L'ouvrir ne consomme rien : l'activation est un bouton.
export default async function InvitePage({
  params, searchParams,
}: { params: Promise<{ lang: string }>; searchParams: Promise<{ token?: string; id?: string; e?: string }> }) {
  const { lang, t } = await pageContext(params);
  const v = t.invite;
  const sp = await searchParams;
  const token = typeof sp.token === "string" && sp.token.length >= 20 && sp.token.length <= 100 ? sp.token : null;
  const id = typeof sp.id === "string" && /^[A-Za-z0-9_-]{16,32}$/.test(sp.id) ? sp.id : null;
  const error = typeof sp.e === "string" ? sp.e : null;

  const view: InvitationView | null = token ? await getInvitationByToken(token) : id ? await getInvitationByPublicId(id) : null;
  const user = await getCurrentUser();

  const message = (title: string, body: string, extra?: React.ReactNode) => (
    <section className="shell narrow pt-6">
      <div className="card stack text-center">
        <Turtle mood="think" className="w-28 mx-auto" />
        <h1 className="text-3xl">{title}</h1>
        <p>{body}</p>
        {extra}
      </div>
    </section>
  );

  // Sans le jeton de l'e-mail ni session, l'identifiant public ne montre rien de l'invitation (adresse, centre, état) :
  // seul le titulaire de l'adresse, connecté, la voit.
  if (!token && id && !user) {
    return message(v.idLoginTitle, v.idLogin, <p><Link className="btn btn-primary" href={`/${lang}/login`}>{v.login}</Link></p>);
  }
  // Compte bloqué ou administrateur : rien n'est révélé, le lien est simplement invalide.
  // Un second envoi du formulaire après une activation réussie revient avec « invalid » : on montre alors « déjà activée ».
  if (!view || view.account === "blocked" || view.account === "admin" || error === "refused" || (error === "invalid" && view.state !== "activated")) {
    return message(v.invalidTitle, v.invalid);
  }
  if (view.state === "activated") {
    return message(v.activatedTitle, v.activated, <p><Link className="btn btn-primary" href={`/${lang}/login`}>{v.login}</Link></p>);
  }
  if (view.state === "center-unavailable") return message(v.invalidTitle, v.unavailable);
  if (view.state !== "pending") return message(v.invalidTitle, v.invalid);
  if (error === "no-stock") return message(v.invalidTitle, v.noStock);

  // Une session d'une autre adresse est ouverte, par exemple sur l'ordinateur du centre (E5).
  if (user && user.email !== view.email) {
    return message(v.wrongTitle, v.wrong, (
      <form action={logoutAction}>
        <input type="hidden" name="lang" value={lang} />
        <button className="btn btn-primary" type="submit">{v.logout}</button>
      </form>
    ));
  }

  const fill = (s: string) => fillText(s, { center: view.centerName });
  const tierName = view.tier === "instructor" ? t.pricing.instructor : t.pricing.dm;
  const levelName = view.level ? `${view.level.federation} · ${view.level.name}` : null;
  const shareBox = (
    <label className="flex items-start gap-2 text-left">
      <input type="checkbox" name="share" className="mt-1.5" />
      <span>{fill(v.share)}<span className="block text-sm muted">{v.shareHint}</span></span>
    </label>
  );
  const limited = error === "limited" && <p className="notice notice-warn" role="alert">{t.login.rateLimited}</p>;

  let action: React.ReactNode;
  if (user) {
    // Compte connecté avec la bonne adresse (fin de E4) : le niveau proposé ne remplace le sien que s'il l'accepte.
    const ownLevel = user.levelId !== null;
    action = (
      <form action={activateInviteAction} className="stack">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="id" value={view.publicId} />
        {shareBox}
        {levelName && (
          <label className="flex items-start gap-2 text-left">
            <input type="checkbox" name="applyLevel" className="mt-1.5" defaultChecked={!ownLevel} />
            <span>{v.applyLevel.replace("{level}", levelName)}</span>
          </label>
        )}
        <button className="btn btn-primary" type="submit">{v.add}</button>
      </form>
    );
  } else if (token && view.account !== "verified") {
    // Nouvelle adresse (E3) : le compte est créé et confirmé par ce bouton.
    action = (
      <form action={activateInviteAction} className="stack">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="token" value={token} />
        {shareBox}
        <p className="text-sm">{v.terms} <a className="link" href={`/${lang}/legal/terms`} target="_blank" rel="noopener">{v.termsLink}</a>.</p>
        <button className="btn btn-primary" type="submit">{v.activate}</button>
      </form>
    );
  } else {
    // Adresse déjà inscrite (E4) : lien de connexion habituel, puis retour ici.
    action = (
      <form action={inviteLoginAction} className="stack">
        <input type="hidden" name="lang" value={lang} />
        <input type="hidden" name="token" value={token ?? ""} />
        <h2 className="text-xl">{v.existingTitle}</h2>
        <p>{v.existing}</p>
        <button className="btn btn-primary" type="submit">{v.sendLink}</button>
      </form>
    );
  }

  return (
    <section className="shell narrow pt-6">
      <div className="card stack">
        <Turtle mood="wave" className="w-28 mx-auto" />
        <h1 className="text-3xl text-center">{fill(v.title)}</h1>
        <p>{v.body}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
          <dt className="font-bold">{v.tier}</dt><dd>{tierName}</dd>
          {levelName && (<><dt className="font-bold">{v.level}</dt><dd>{levelName}</dd></>)}
          <dt className="font-bold">{v.for}</dt><dd className="break-all">{view.email}</dd>
        </dl>
        {limited}
        {action}
      </div>
    </section>
  );
}
