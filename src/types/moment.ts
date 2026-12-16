export type MomentCategory =
  | 'Buổi sáng'
  | 'Phố phường'
  | 'Gia đình & Bạn bè'
  | 'Bữa cơm'
  | 'Du ngoạn';

export type MomentAspectRatio = '16:9' | '4:3' | '3:4' | '1:1';

export type ViewMode = 'editorial' | 'grid' | 'timeline';

export interface MomentItem {
  id: string;
  uid: string;
  title: string;
  story: string;
  date: string; // YYYY-MM-DD
  category: MomentCategory;
  location: string;
  mood: string;
  imageUrl: string;
  localMediaKey: string;
  aspectRatio: MomentAspectRatio;
  isFavorite: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MomentInput {
  title: string;
  story: string;
  date: string;
  category: MomentCategory;
  location: string;
  mood: string;
  imageUrl: string;
  localMediaKey: string;
  aspectRatio: MomentAspectRatio;
  isFavorite: boolean;
}

export interface ValidationErrors {
  title?: string;
  story?: string;
  date?: string;
  category?: string;
  location?: string;
  mood?: string;
  imageUrl?: string;
}

export interface MomentFilterOptions {
  category: MomentCategory | 'Tất cả';
  searchQuery: string;
  favoritesOnly: boolean;
}

export interface ArchiveStats {
  totalMoments: number;
  favoriteCount: number;
  uniqueLocations: number;
  activeYearRange: string;
}

export interface MonthGroup {
  monthKey: string;
  label: string;
  items: MomentItem[];
}
