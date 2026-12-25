// Types for our pictures. This is where TypeScript earns its keep: we encode what
// a picture ACTUALLY looks like, and the compiler enforces what we used to have to
// remember.

/** An APOD entry that is an IMAGE. */
export interface ApodImage {
  media_type: 'image';        // the discriminant — a literal, not just `string`
  date: string;               // YYYY-MM-DD — also the unique id
  title: string;
  explanation: string;
  url: string;                // the small copy, for the cards
  hdurl?: string;             // the original — only images have one
  copyright?: string;         // absent for NASA's own pictures
}

/** An APOD entry that is a VIDEO (a YouTube player or an .mp4 file). */
export interface ApodVideo {
  media_type: 'video';
  date: string;
  title: string;
  explanation: string;
  url: string;                // the player or the file
  copyright?: string;
  // NOTE: no `hdurl`. Our videos never have one — the type says so, so you can't reach for it.
}

/**
 * A DISCRIMINATED UNION.
 *
 * `media_type` is the discriminant: once you check it, TypeScript NARROWS the
 * type and knows exactly which fields exist.
 *
 *   if (pic.media_type === 'image') {
 *     pic.hdurl   // ✅ exists here (string | undefined)
 *   } else {
 *     pic.hdurl   // ❌ compile error — videos have no hdurl
 *   }
 *
 * The bug class "I forgot the media_type check" becomes impossible to write.
 */
export type Apod = ApodImage | ApodVideo;

/**
 * A LITERAL UNION instead of `number`.
 *
 * `rating: number` would let you write `rating = 47` or `rating = -3`. This
 * makes those a compile error. The set of legal values IS the type.
 */
export type Rating = 0 | 1 | 2 | 3 | 4 | 5;

// ---------- The application state, in one shape (this step) ----------
// Replacing the vanilla dozen loose `let` variables.

export type SortKey = 'title' | 'date' | 'rating';
export type SortDirection = 'asc' | 'desc';

/**
 * Loading state as a UNION, not booleans.
 *
 * The vanilla code had `isLoading` and `error` as SEPARATE variables. Nothing
 * stopped `isLoading = true` AND `error = 'failed'` at the same time — an
 * impossible state the UI would render as nonsense. Modelled as a union, that
 * combination CANNOT be constructed. This is "make illegal states unrepresentable".
 */
export type LoadStatus =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'loaded' }
  | { state: 'error'; message: string; retryable: boolean };

/** A saved picture, plus the user's own annotations. */
export interface SavedPicture {
  picture: Apod;
  rating: Rating;             // 0–5, enforced — not any number
  notes: string;
  tags: string[];
  savedAt: string;            // the day you saved it: YYYY-MM-DD
}

/** The whole application state, in one shape. */
export interface AppState {
  pictures: Apod[];
  singles: Apod[];            // fetched one by one, from a deep link (lesson 21)
  saved: SavedPicture[];
  status: LoadStatus;

  // gallery
  searchQuery: string;
  daysToShow: number;

  // collection
  collectionQuery: string;
  sortKey: SortKey;
  sortDirection: SortDirection;
  currentPage: number;
  pageSize: number;
}
