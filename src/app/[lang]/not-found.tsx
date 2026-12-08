import Link from "next/link";
import { Turtle } from "@/components/Turtle";

// Page 404 : sans accès aux paramètres, elle reste en anglais.
export default function NotFound() {
  return (
    <section className="shell narrow pt-10">
      <div className="card stack text-center">
        <Turtle mood="sad" className="w-36 mx-auto" />
        <h1 className="text-3xl">This page drifted away.</h1>
        <p><Link className="btn btn-primary" href="/">Back to the surface</Link></p>
      </div>
    </section>
  );
}
