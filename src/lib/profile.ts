// Valeurs autorisées du profil candidat. Partagé entre le formulaire, la validation et l'admin.
export const AGE_RANGES = ["18-24", "25-34", "35-44", "45-54", "55+"] as const;
export const DIVE_COUNTS = ["<60", "60-100", "100-500", "500+"] as const;
export const REFERRALS = ["instructor", "friend", "forum", "search", "social", "other"] as const;
export const GOALS = ["work-center", "season-abroad", "club-volunteer", "undecided"] as const;

// Codes pays ISO 3166-1. Les noms sont produits par Intl.DisplayNames dans la langue du candidat.
export const COUNTRIES = "AD AE AF AG AI AL AM AO AR AS AT AU AW AZ BA BB BD BE BF BG BH BI BJ BM BN BO BQ BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG ER ES ET FI FJ FM FO FR GA GB GD GE GF GH GI GL GM GN GP GQ GR GT GU GW GY HK HN HR HT HU ID IE IL IN IQ IR IS IT JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MG MH MK ML MM MN MO MQ MR MT MU MV MW MX MY MZ NA NC NE NG NI NL NO NP NR NZ OM PA PE PF PG PH PK PL PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WS YE YT ZA ZM ZW".split(" ");

export function countryOptions(lang: string): { code: string; name: string }[] {
  const names = new Intl.DisplayNames([lang, "en"], { type: "region" });
  return COUNTRIES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) => a.name.localeCompare(b.name, lang));
}
