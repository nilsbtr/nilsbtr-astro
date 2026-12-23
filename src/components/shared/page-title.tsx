import { cn } from "@/lib/utils";

/** The title of an account screen. It is a sentence, and sentences end in the site's full stop. */
export function PageTitle({ children, className }: { children: string; className?: string }) {
  const words = children.split(" ");
  const last = words.pop();

  return (
    <h1 className={cn("display", className)}>
      {words.map((word) => `${word} `)}
      <span className="whitespace-nowrap">
        {last}
        <i aria-hidden="true" className="title-stop" />
      </span>
    </h1>
  );
}
