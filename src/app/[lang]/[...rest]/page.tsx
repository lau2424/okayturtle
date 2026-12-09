import { notFound } from "next/navigation";

// Toute adresse inconnue sous une langue passe ici, pour afficher la page 404 du site
// (traduite, avec l'en-tête et le lien d'accueil) au lieu de la page 404 nue de Next.js.
export default function UnknownPage() {
  notFound();
}
