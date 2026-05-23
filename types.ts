export interface User {
  id: string;
  name: string;
  email: string;
  preferences: string[];
  measurements?: {
    height?: string;
    weight?: string;
    bodyType?: string;
  };
  hasCompletedOnboarding: boolean;
  profileImage?: string | null;  // ADD THIS
}


export enum ClothingCategory {
  TOP = 'Top',
  BOTTOM = 'Bottom',
  DRESS = 'Dress',
  OUTERWEAR = 'Outerwear',
  SHOES = 'Shoes',
  ACCESSORY = 'Accessory',
  UNKNOWN = 'Unknown'
}

export interface ClothingItem {
  id: string;
  imageUrl: string;
  category: ClothingCategory;
  color: string;
  tags: string[];
  season: 'Spring' | 'Summer' | 'Fall' | 'Winter' | 'All';
  user_id?: string;
  created_at?: string;
}

export interface Trend {
  id: string;
  title: string;
  imageUrl: string;
  description: string;
  region?: string;
  fitScore?: number; // 0-100
  tags: string[];
}

export interface Outfit {
  id: string;
  name: string;
  items: ClothingItem[];
  matchScore: number;
  reasoning: string;
}

export interface AIAnalysisResult {
  category: string;
  color: string;
  season: string;
  tags: string[];
}