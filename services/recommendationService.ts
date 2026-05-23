import { ClothingItem } from '../types';

// Use environment variable for API base URL, defaults to localhost for development
const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export interface RecommendationRequest {
  user_id: string;
  occasion_type: string;
  event_time?: string;
  location?: { city: string; weather?: string };
  min_score?: number;
}

export interface RecommendationResponse {
  suitable_items: Array<{
    item: ClothingItem;
    score: number;
    factors: {
      category: number;
      color: number;
      style: number;
      condition: number;
      season: number;
    };
  }>;
  online_recommendations: Array<{
    title: string;
    price: number;
    link: string;
    image_url: string;
    relevance_score: number;
  }>;
  metadata: {
    total_items_scored: number;
    suitable_items_count: number;
    min_score: number;
    has_online_recommendations: boolean;
  };
}

export interface WardrobeItemRequest {
  user_id: string;
  image_url: string;
  category: string;
  color: string;
  tags: string[];
  season: string;
}

export interface UserPreferencesRequest {
  user_id: string;
  preferences: string[];
  measurements: { [key: string]: any };
}

// Get recommendations for an occasion
export const getRecommendations = async (
  request: RecommendationRequest
): Promise<RecommendationResponse> => {
  const response = await fetch(`${API_BASE_URL}/recommendations`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Failed to get recommendations: ${response.statusText}`);
  }

  return response.json();
};

// Add item to wardrobe
export const addWardrobeItem = async (
  request: WardrobeItemRequest
): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/wardrobe/items`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Failed to add wardrobe item: ${response.statusText}`);
  }

  return response.json();
};

// Get user's wardrobe
export const getUserWardrobe = async (userId: string): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/wardrobe/${userId}`);

  if (!response.ok) {
    throw new Error(`Failed to get wardrobe: ${response.statusText}`);
  }

  return response.json();
};

// Update user preferences
export const updateUserPreferences = async (
  request: UserPreferencesRequest
): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/users/preferences`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(request),
  });

  if (!response.ok) {
    throw new Error(`Failed to update preferences: ${response.statusText}`);
  }

  return response.json();
};

// Get user preferences
export const getUserPreferences = async (userId: string): Promise<any> => {
  const response = await fetch(`${API_BASE_URL}/users/${userId}/preferences`);

  if (!response.ok) {
    throw new Error(`Failed to get preferences: ${response.statusText}`);
  }

  return response.json();
};

// Track outfit usage (for learning)
export const trackOutfitUsage = async (
  userId: string,
  itemIds: string[],
  occasion: string,
  feedback?: 'liked' | 'disliked' | 'neutral'
): Promise<any> => {
  // This would be a custom endpoint in your API
  // For now, we'll just update user preferences with usage data
  const response = await getUserPreferences(userId);
  const currentPrefs = response.preferences || [];
  
  // Add occasion to preferences if user liked it
  if (feedback === 'liked' && !currentPrefs.includes(occasion)) {
    currentPrefs.push(occasion);
    await updateUserPreferences({
      user_id: userId,
      preferences: currentPrefs,
      measurements: response.measurements || {}
    });
  }

  return { success: true };
};
