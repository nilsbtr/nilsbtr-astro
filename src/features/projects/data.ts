type ProjectLink = { label: string; href: string };

export type Project = {
  /** Also the address of its section on the page. */
  id: string;
  name: string;
  /** What the first sentence of the page calls it, with its article. */
  mention: readonly [article: string, words: string];
  /** Replaces name and tagline on the page, if both make one sentence. */
  headline?: string;
  /** What it is, in one sentence. */
  tagline: string;
  about: string;
  /** What it is made with and where it runs. */
  made: string;
  /** Where to get it. */
  open: ProjectLink;
  source?: ProjectLink;
  /** What to do first, if the exhibit doesn't say so itself. */
  hint?: string;
  note?: string;
  /** Leads there once more from below an exhibit that fills the window. */
  more?: string;
  /** The color of its disc: that of the product, a little quieter on paper. */
  tone: { ink: string; paper: string };
  /** Next to its exhibit, or above it if that needs the full width. A statement is one large sentence. */
  layout: "beside" | "above" | "statement";
  /** For search engines. */
  schema:
    | { type: "MobileApplication" | "WebApplication"; system: string; category: string }
    | { type: "WebSite"; system?: undefined };
};

/** In the order they appear on the page. Each one has its exhibit in `Tour.astro`. */
export const PROJECTS = [
  {
    id: "lift-flow",
    name: "Lift Flow",
    mention: ["a", "gym tracker"],
    tagline: "A gym tracker that keeps everything on the phone.",
    about:
      "No account, no server, no ads. It knows what you lifted last time, suggests the next weight, shows which plates to load and starts the rest timer by itself.",
    made: "Made with Flutter, Dart and SQLite, for Android 7 and newer.",
    open: {
      label: "Get it on GitHub",
      href: "https://github.com/nilsbtr/lift-flow/releases/latest",
    },
    source: { label: "Read the code", href: "https://github.com/nilsbtr/lift-flow" },
    hint: "Try it first: check off the next set.",
    tone: { ink: "#2e6cb8", paper: "#3a62a6" },
    layout: "beside",
    schema: {
      type: "MobileApplication",
      system: "Android 7 or newer",
      category: "HealthApplication",
    },
  },
  {
    id: "dim-wishlist-editor",
    name: "DIM Wishlist Editor",
    mention: ["an", "editor for Destiny wishlists"],
    tagline: "Pick the perks you want in Destiny 2, and never miss the drop that has them.",
    about:
      "Weapons in Destiny 2 drop with random perks. In the editor you pick the ones you are after, and Destiny Item Manager, or DIM, gives a thumbs-up to every copy that has them. Its weapon data is checked for updates every day.",
    made: "Made with TypeScript, React and TanStack Start. Runs in the browser, without an account.",
    open: { label: "Open the editor", href: "https://wishlist.punchedyou.de" },
    source: { label: "Read the code", href: "https://github.com/nilsbtr/dim-wishlist-editor" },
    note: "A fan project, not affiliated with Bungie or Destiny Item Manager. Destiny and its pictures belong to Bungie.",
    more: "Open the full editor",
    tone: { ink: "#f5a11f", paper: "#e8a33d" },
    layout: "above",
    schema: { type: "WebApplication", system: "Any", category: "GameApplication" },
  },
  {
    id: "this-site",
    name: "This site",
    mention: ["the", "site you're on"],
    headline: "This site's homepage is one sentence, and its full stop does all the work.",
    tagline: "The homepage is one sentence, and its full stop does all the work.",
    about:
      "It stops at a line of code, lifts a barbell, plays six strings and works a slider before it ends the sentence. This is not a recording but the page itself, only smaller.",
    made: "Made with Astro, GSAP and Anime.js, and React where people sign in.",
    open: { label: "Open the homepage", href: "/" },
    tone: { ink: "var(--sand)", paper: "#cda866" },
    layout: "statement",
    schema: { type: "WebSite" },
  },
] as const satisfies readonly Project[];

export type ProjectId = (typeof PROJECTS)[number]["id"];
