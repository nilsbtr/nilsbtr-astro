type TechMark = {
  /** Outline of the logo on a 24 by 24 grid. */
  path?: string;
  /** Stands in for a logo where there is none. */
  initials?: string;
};

export type Tech = {
  id: string;
  name: string;
  mark: TechMark;
  description: string;
  /** Short status shown next to the name, e.g. "waiting for stable". */
  badge?: string;
  href?: string;
};

type TechGroup = {
  label?: string;
  items: readonly Tech[];
};

export type TechCategory = {
  id: string;
  label: string;
  caption?: string;
  /** What carries the category. */
  core: readonly Tech[];
  /** The rest, listed smaller. */
  more?: readonly TechGroup[];
};
