/**
 * Types for NASA's APOD API.
 *
 * This file is where TypeScript earns its keep. Look at what the API
 * actually returns and compare it to what our vanilla code assumed:
 *
 *   - `media_type` is 'image' OR 'video'. The vanilla code checked for
 *     this... in some places. Miss one and you render a video URL into
 *     an <img> tag and get a broken image.
 *
 *   - `hdurl` only exists for images. The vanilla code wrote
 *     `pic.hdurl || pic.url` — which works, but only because someone
 *     REMEMBERED. Nothing enforced it.
 *
 *   - `copyright` is often absent (public-domain images have no owner).
 *     Forget the guard and you print "© undefined".
 *
 * Below, these facts are encoded in the type system, so the compiler
 * enforces what we previously had to remember.
 */

/** An APOD entry that is an image. */
export interface ApodImage {
  media_type: 'image';
  date: string; // YYYY-MM-DD — also the unique id
  title: string;
  explanation: string;
  url: string;
  /** Only images have a high-res version — and not always even then. */
  hdurl?: string;
  /** Absent for public-domain images. */
  copyright?: string;
  service_version?: string;
}

/** An APOD entry that is a video (usually a YouTube/Vimeo embed). */
export interface ApodVideo {
  media_type: 'video';
  date: string;
  title: string;
  explanation: string;
  url: string;
  /** Videos never have `hdurl`. The type says so, so you can't reach for it. */
  copyright?: string;
  thumbnail_url?: string;
  service_version?: string;
}

/**
 * A DISCRIMINATED UNION.
 *
 * `media_type` is the discriminant: once you check it, TypeScript narrows
 * the type and knows exactly which fields exist.
 *
 *   if (pic.media_type === 'image') {
 *     pic.hdurl   // ✅ exists (string | undefined)
 *   } else {
 *     pic.hdurl   // ❌ compile error — videos have no hdurl
 *   }
 *
 * This is the single most valuable thing types give us here: the bug
 * class "I forgot the media_type check" becomes impossible to write.
 */
export type Apod = ApodImage | ApodVideo;

/** A picture the user has saved, plus their own annotations. */
export interface SavedPicture {
  /** The APOD it was saved from. */
  picture: Apod;
  /** 0 = not yet rated. 1–5 once rated. */
  rating: Rating;
  notes: string;
  tags: string[];
  savedAt: string;
}

/**
 * A LITERAL UNION instead of `number`.
 *
 * `rating: number` would let you write `rating = 47` or `rating = -3`.
 * This type makes those a compile error. The set of legal values IS the type.
 */
export type Rating = 0 | 1 | 2 | 3 | 4 | 5;

/** Which column the collection table is sorted by. */
export type SortKey = 'title' | 'date' | 'rating';
export type SortDirection = 'asc' | 'desc';

/** The whole application state, in one shape. */
export interface AppState {
  pictures: Apod[];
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

/**
 * Loading state as a UNION, not booleans.
 *
 * The vanilla code had `isLoading` and `error` as separate variables.
 * Nothing stopped `isLoading = true` AND `error = 'failed'` at the same
 * time — an impossible state that the UI would render nonsensically.
 *
 * Modelled as a union, that combination cannot be constructed. This is
 * "make illegal states unrepresentable", and it's the core idea behind
 * using types well.
 */
export type LoadStatus =
  | { state: 'idle' }
  | { state: 'loading' }
  | { state: 'loaded' }
  | { state: 'error'; message: string; retryable: boolean };

/** User settings. */
export interface Settings {
  displayName: string;
  email: string;
  avatarUrl: string;
  bio: string;
  theme: Theme;
  defaultDays: number;
  defaultPageSize: number;
  confirmBeforeRemove: boolean;
}

export type Theme = 'dark' | 'light';

/** Routes. Each carries exactly the params it needs — no more, no less. */
export type Route =
  | { name: 'home' }
  | { name: 'gallery' }
  | { name: 'collection' }
  | { name: 'detail'; date: string }
  | { name: 'settings' }
  | { name: 'contact' }
  | { name: 'register' }
  | { name: 'notfound' };

export type RouteName = Route['name'];

/** A validation rule: give it a value, get an error message or null. */
export type Rule<T = unknown> = (value: T) => string | null;

/** field name → error message */
export type ValidationErrors<T> = Partial<Record<keyof T, string>>;
