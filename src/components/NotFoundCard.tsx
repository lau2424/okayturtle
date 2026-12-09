"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Turtle } from "@/components/Turtle";

type Copy = { title: string; home: string };

export function NotFoundCard({ copy }: { copy: { en: Copy; fr: Copy } }) {
  const { lang } = useParams<{ lang?: string }>();
  const shown = lang === "fr" ? "fr" : "en";
  const c = copy[shown];
  return (
    <section className="shell narrow pt-10">
      <div className="card stack text-center">
        <Turtle mood="sad" className="w-36 mx-auto" />
        <h1 className="text-3xl">{c.title}</h1>
        <p><Link className="btn btn-primary" href={`/${shown}`}>{c.home}</Link></p>
      </div>
    </section>
  );
}
