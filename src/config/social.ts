import { siBluesky, siGithub, siInstagram, siSpotify, siX } from "simple-icons";

type Social = {
  name: string;
  handle: string;
  href: string;
  /** What there is to find, in a few words. */
  about: string;
  /** Whether it is a place to write to me. The others are for looking around. */
  isForMessages: boolean;
  /** Outline of the logo on a 24 by 24 grid. */
  icon: string;
};

/** A plain pair of notes, as stats.fm has no logo in the icon set. */
const NOTES = "M9 3v11.1A4 4 0 1 0 11 17.5V7.6l8-1.8v6.3a4 4 0 1 0 2 3.4V1.2L9 3Z";

export const SOCIALS = [
  {
    name: "GitHub",
    handle: "nilsbtr",
    href: "https://github.com/nilsbtr",
    about: "Code",
    isForMessages: false,
    icon: siGithub.path,
  },
  {
    name: "Instagram",
    handle: "@nilsbttr",
    href: "https://instagram.com/nilsbttr",
    about: "Photos",
    isForMessages: true,
    icon: siInstagram.path,
  },
  {
    name: "Spotify",
    handle: "nilsbtr",
    href: "https://open.spotify.com/user/0hxq229m6k3sbxi4q4mjk3n91",
    about: "Playlists",
    isForMessages: false,
    icon: siSpotify.path,
  },
  {
    name: "stats.fm",
    handle: "nilsbtr",
    href: "https://stats.fm/nilsbtr",
    about: "Listening history",
    isForMessages: false,
    icon: NOTES,
  },
  {
    name: "Twitter",
    handle: "@digitalstave",
    href: "https://twitter.com/digitalstave",
    about: "Short posts",
    isForMessages: true,
    icon: siX.path,
  },
  {
    name: "Bluesky",
    handle: "@nilsbtr.bsky.social",
    href: "https://bsky.app/profile/nilsbtr.bsky.social",
    about: "Short posts",
    isForMessages: true,
    icon: siBluesky.path,
  },
] as const satisfies readonly Social[];

export const socialHref = (name: (typeof SOCIALS)[number]["name"]) =>
  SOCIALS.find((social) => social.name === name)!.href;
