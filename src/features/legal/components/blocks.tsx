import type { ComponentProps, ReactNode } from "react";

import { cn } from "@/lib/utils";

import type { LegalLanguage } from "../types";
import { ExternalLink } from "./external-link";

/*
 * The vocabulary legal texts are written in: paragraphs, lists, facts and
 * highlighted notes. Each one carries its own type styles, so the texts read
 * as plain markup. They render to static HTML and ship no script.
 */

export function P({ className, ...props }: ComponentProps<"p">) {
  return <p className={cn("text-pretty", className)} {...props} />;
}

export function List({ items, className }: { items: ReactNode[]; className?: string }) {
  return (
    <ul className={cn("grid list-disc gap-1.5 pl-5 marker:text-foreground/40", className)}>
      {items.map((item, index) => (
        <li key={index} className="pl-1 text-pretty">
          {item}
        </li>
      ))}
    </ul>
  );
}

const NEW_TAB_HINTS = { de: "(öffnet in neuem Tab)", en: "(opens in a new tab)" } as const;

/** A prose link: on-site, mail and phone open in place, anything else in a new tab. */
export function ProseLink({
  href,
  lang = "en",
  children,
}: {
  href: string;
  /** Language of the surrounding text, for the hint read out on off-site links. */
  lang?: LegalLanguage;
  children: ReactNode;
}) {
  const className = "link text-foreground";

  if (/^(\/|#|mailto:|tel:)/.test(href)) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }

  return (
    <ExternalLink href={href} newTabHint={NEW_TAB_HINTS[lang]} className={className}>
      {children}
    </ExternalLink>
  );
}

/** A legal reference. Kept on one line, so "Art. 6" never ends up on two. */
export function Ref({ children }: { children: ReactNode }) {
  return <span className="whitespace-nowrap text-foreground/85">{children}</span>;
}

/** A note that has to stand apart from the text around it. */
export function Callout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-secondary/60 p-5 sm:p-6">
      <p className="font-semibold text-foreground">{title}</p>
      <div className="mt-2 grid gap-3">{children}</div>
    </div>
  );
}

/** Short facts in two columns, best taken in at a glance. */
export function Facts({ children }: { children: ReactNode }) {
  return <div className="my-2 grid gap-x-10 gap-y-7 sm:grid-cols-2">{children}</div>;
}

export function Fact({
  label,
  title,
  children,
}: {
  /** What the title stands for, e.g. the article a right rests on. */
  label?: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="flex flex-wrap items-baseline justify-between gap-x-3 border-b border-border pb-2 font-semibold text-foreground">
        {title}
        {label && <span className="text-sm font-normal text-muted-foreground">{label}</span>}
      </p>
      <div className="mt-2.5 text-[0.9375rem] leading-relaxed text-pretty">{children}</div>
    </div>
  );
}

export type StorageEntry = {
  name: string;
  kind: string;
  purpose: ReactNode;
  duration: ReactNode;
};

/** What the site keeps in the browser: one row per cookie or storage entry. */
export function StorageTable({
  entries,
  labels,
}: {
  entries: StorageEntry[];
  labels: { purpose: string; duration: string };
}) {
  return (
    <div className="my-2 divide-y divide-border border-y border-border">
      {entries.map((entry) => (
        <div key={entry.name} className="grid gap-2 py-5 sm:grid-cols-[13.5rem_1fr] sm:gap-6">
          <div>
            <code className="font-mono text-[0.8125rem] break-all text-foreground">
              {entry.name}
            </code>
            <span className="block text-sm">{entry.kind}</span>
          </div>
          <dl className="grid gap-1 text-[0.9375rem] leading-relaxed">
            <div>
              <dt className="sr-only">{labels.purpose}</dt>
              <dd className="text-pretty">{entry.purpose}</dd>
            </div>
            <div className="flex flex-wrap gap-x-1.5">
              <dt className="text-foreground/85">{labels.duration}</dt>
              <dd>{entry.duration}</dd>
            </div>
          </dl>
        </div>
      ))}
    </div>
  );
}

/** Stands in for a detail that hasn't been configured, so the gap can't go unnoticed. */
export function Missing({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-sm border border-dashed border-destructive/60 px-1.5 py-0.5 font-mono text-xs text-destructive">
      {children}
    </span>
  );
}

/** Lets an Astro page place a text. Without a client directive it stays plain HTML. */
export function SectionContent({ content }: { content: ReactNode }) {
  return <>{content}</>;
}
