import en from "@/lib/i18n/dictionaries/en.json";
import fr from "@/lib/i18n/dictionaries/fr.json";
import { NotFoundCard } from "@/components/NotFoundCard";

// Une page 404 ne reçoit pas les paramètres de la route : la langue est lue dans l'adresse, côté navigateur.
// Seuls les deux textes utiles de chaque langue traduite sont envoyés.
const copy = {
  en: { title: en.errors.notFound, home: en.errors.home },
  fr: { title: fr.errors.notFound, home: fr.errors.home },
};

export default function NotFound() {
  return <NotFoundCard copy={copy} />;
}
