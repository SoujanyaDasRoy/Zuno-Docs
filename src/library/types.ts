/** The colours folders and tags take in turn. ui.css says how each one looks in both themes. */
export const hues = ['blue', 'orange', 'violet', 'pink', 'yellow', 'green'] as const;
export type Hue = (typeof hues)[number] | 'grey' | 'lime';

/** One piece of a document: a block, something inside a line, or a run of text. The editor reads and writes this form. */
export type Piece = {
  type: string;
  text?: string;
  attrs?: Record<string, unknown>;
  marks?: { type: string; attrs?: Record<string, unknown> }[];
  content?: Piece[];
};

export type Reply = { by: string; at: number; text: string; changed?: boolean };
export type Comment = Reply & {
  id: string;
  replies: Reply[];
  /** Its own words were deleted, but not what others answered. */
  gone?: boolean;
  /** Who resolved it. Just `true` in documents from before Zuno kept that. */
  resolved?: string | boolean;
};

/** A sheet of paper and its margins, in centimetres. ui/paper.ts knows how big each size is. */
export type Paper = {
  size: 'A3' | 'A4' | 'A5' | 'Letter' | 'Legal';
  /** Lying on its long side. */
  side: boolean;
  top: number;
  right: number;
  bottom: number;
  left: number;
};
/** A place in the margins of every page: at the top or bottom, and there at the start, in the middle or at the end. */
export type Spot = 't0' | 't1' | 't2' | 'b0' | 'b1' | 'b2';
export type Heads = {
  words: Partial<Record<Spot, string>>;
  /** Where the page number stands, if anywhere. */
  at: Spot | null;
  /** How it looks: 2, Page 2, or 2 of 5. */
  look: 0 | 1 | 2;
  /** Page one goes without its number. */
  skip: boolean;
};

/** Something you note about a document or a file yourself, such as "Due date". */
export type Fact = {
  name: string;
  kind: 'words' | 'day' | 'number' | 'choice' | 'yes';
  /** As it was written. A day is 2027-01-15. Empty until you fill it in. */
  value: string;
  /** What there is to choose from, for one of a few. */
  choices?: string[];
};

export type Doc = {
  id: string;
  title: string;
  /** Its one location. null is the top of the workspace, or inside another document. */
  folder: string | null;
  /** The document it is a page inside of. places.ts knows which folder that is in. */
  parent?: string;
  tags: string[];
  star: boolean;
  /** What it is about, in a sentence. */
  about?: string;
  facts?: Fact[];
  /** A template: new documents are made from it, and lists leave it out. Its name stands apart from the title in its text. `into` is the folder they go into. */
  template?: { name: string; into: string | null };
  body: Piece;
  /** The file in Assets it was made from, such as a Word file. */
  from?: string;
  comments: Comment[];
  /** How it was last looked at. Both views show the same document. */
  view: 'canvas' | 'pages';
  /** Its paper, if someone chose any. Otherwise A4 with ordinary margins. */
  paper?: Paper;
  heads?: Heads;
  created: number;
  /** Who made it. Documents from before Zuno kept this don't say, so ask `madeBy`. */
  author?: string;
  edited: number;
  /** Who edited it last. */
  by: string;
  /** When you last opened it, or 0. */
  opened: number;
  /** When it went to the Recycle Bin. */
  binned?: number;
  /** When it last came back out of it. */
  back?: number;
  /** The document this is a second version of, until someone chooses between them. `join` in library.ts makes these. */
  twin?: string;
  /** Goes up by one with every save, so a save can tell that another tab got there first. */
  rev: number;
};

/** Folders and tags are listed in the order they were made. */
export type Folder = { id: string; name: string; hue: Hue; parent: string | null; made: number };
export type Tag = { id: string; name: string; hue: Hue; made: number };
