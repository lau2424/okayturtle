/** Adresse canonique : sans alias « +xxx », et sans points pour Gmail. */
export function canonicalEmail(email: string): string {
  const [localRaw, domainRaw = ""] = email.trim().toLowerCase().split("@");
  let local = localRaw.split("+")[0];
  let domain = domainRaw;
  if (domain === "googlemail.com") domain = "gmail.com";
  if (domain === "gmail.com") local = local.replace(/\./g, "");
  return `${local}@${domain}`;
}
