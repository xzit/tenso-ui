/** A block as the editors list it, read from the registry index on the server. */
export interface EditorBlock {
  name: string;
  title: string;
  category: string;
  pro: boolean;
  /** Screenshots from `pnpm previews`, when captured. */
  image?: PreviewImages;
}

export interface EditorCategory {
  id: string;
  title: string;
  blocks: EditorBlock[];
}

/** Light and dark screenshot paths under /previews. */
export interface PreviewImages {
  light: string;
  dark: string;
}
