
export enum UserRole {
  GUEST = 'guest',
  USER = 'user',
  PREMIUM = 'premium',
  ADMIN = 'admin'
}

// Added TheaterLocation interface to fix import error in TheaterMap.tsx
export interface TheaterLocation {
  id?: string;
  name: string;
  lat: number;
  lng: number;
  address?: string;
  showtimes?: string[];
}

export interface PersonalScheduleItem {
  id: string;
  movieId: string;
  movieTitle: string;
  posterUrl: string;
  scheduledDate: string; // ISO string
  notes?: string;
  reminder: boolean;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  preferences?: {
    favoriteGenres: string[];
    preferredLanguage: string;
  };
  watchlist: string[]; // Array of Movie IDs
  personalSchedule: PersonalScheduleItem[];
  premiumSince?: string;
}

export interface AspectRating {
  story: number;
  direction: number;
  acting: number;
  music: number;
  cinematography: number;
  emotionalImpact: number;
  rewatchValue: number;
}

// NEW: Vibe Definition
export type VibeType = 'slappedHard' | 'worthTheSlap' | 'softSlap' | 'missedTheSlap';

export const VIBE_CONFIG: Record<VibeType, { label: string; color: string; weight: number }> = {
  slappedHard: { label: 'Slapped Hard', color: '#a855f7', weight: 100 }, // Purple
  worthTheSlap: { label: 'Worth the Slap', color: '#22c55e', weight: 75 }, // Green
  softSlap: { label: 'Soft Slap', color: '#eab308', weight: 40 }, // Yellow
  missedTheSlap: { label: 'Missed the Slap', color: '#ef4444', weight: 0 }, // Red
};

export interface Review {
  id: string;
  userId: string;
  userName: string; // Stored as a snapshot
  userRole: UserRole;
  movieId: string;
  content: string;
  aspects: AspectRating;
  vibe: VibeType; // NEW
  timestamp: string;
  likes: number;
}

export interface DiscussionThread {
  id: string;
  movieId: string;
  userId: string;
  userName: string; // Stored as a snapshot
  title: string;
  comments: {
    id: string;
    userId: string;
    userName: string;
    content: string;
    timestamp: string;
  }[];
}

export interface GroupWatchSession {
  id: string;
  movieId: string;
  movieTitle: string;
  hostId: string;
  hostName: string;
  scheduledDate: string;
  notes: string;
}

export interface StreamingPlatform {
  name: string;
  url: string;
  logoUrl: string;
}

export interface Movie {
  id: string;
  title: string;
  posterUrl: string;
  backdropUrl: string;
  overview: string;
  releaseDate: string;
  genres: string[];
  runtime: number;
  language: string;
  popularity: number; // For trending

  // New Metadata Fields
  director: string;
  writer: string;
  cast: string[];
  crew: string[]; // NEW: Added crew property
  productionCompany: string;
  country: string;
  ageRating: string;
  trailerUrl?: string; // YouTube URL

  // Watch Options
  platforms: StreamingPlatform[];

  // Aggregated data
  averageAspects: AspectRating;
  vibeCounts: Record<VibeType, number>; // NEW: Stores count of each vibe
  overallScore: number; // Calculated from aspects
  voteCount: number;
  editorialSummary?: string;
  rankOrder?: number;
}

export type AspectKey = keyof AspectRating;

export const ASPECT_LABELS: Record<AspectKey, string> = {
  story: 'Story',
  direction: 'Direction',
  acting: 'Acting',
  music: 'Music',
  cinematography: 'Visuals',
  emotionalImpact: 'Emotion',
  rewatchValue: 'Rewatch',
};
