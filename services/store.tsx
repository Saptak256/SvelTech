import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { User, ClothingItem, Trend } from '../types';
import supabase from './supabase';

interface AppState {
  user: User | null;
  wardrobe: ClothingItem[];
  trends: Trend[];
  favorites: string[];
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<{ success: boolean }>;
  signup: (
    email: string,
    password: string,
    username?: string
  ) => Promise<{ needsVerification: boolean }>;
  logout: () => Promise<void>;
  updateUser: (updates: Partial<User>) => Promise<{ success: boolean; error?: string }>;
  addToWardrobe: (item: ClothingItem) => Promise<void>;
  removeFromWardrobe: (id: string) => Promise<void>;
  toggleFavorite: (id: string) => void;
  dbError?: string | null;
}

const StoreContext = createContext<AppState | undefined>(undefined);

// -----------------------------------------------------------------------------
// MOCK DATA
// -----------------------------------------------------------------------------
const MOCK_TRENDS: Trend[] = [
  { id: 't1', title: 'Oversized Blazers', imageUrl: 'https://picsum.photos/400/600?random=1', description: 'Power dressing meets comfort.', tags: ['formal'], fitScore: 92 },
  { id: 't2', title: 'Chunky Sneakers', imageUrl: 'https://picsum.photos/400/600?random=2', description: 'Statement footwear.', tags: ['streetwear'], fitScore: 78 },
  { id: 't3', title: 'Pastel Monochromes', imageUrl: 'https://picsum.photos/400/600?random=3', description: 'Soft hues.', tags: ['spring'], fitScore: 85 },
  { id: 't4', title: 'Cargo Pants', imageUrl: 'https://picsum.photos/400/600?random=4', description: 'Utility style.', tags: ['utility'], fitScore: 65 },
];

// -----------------------------------------------------------------------------
// Provider
// -----------------------------------------------------------------------------
export const StoreProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [wardrobe, setWardrobe] = useState<ClothingItem[]>([]);
  const [trends] = useState<Trend[]>(MOCK_TRENDS);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  // snake_case → camelCase
  const dbToUser = (row: any): User => {
    if (!row) return null as any;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      preferences: row.preferences ?? [],
      measurements: row.measurements ?? {},
      hasCompletedOnboarding:
        row.has_completed_onboarding ??
        row.hasCompletedOnboarding ??
        false,
      profileImage: row.profile_image ?? null,
    };
  };

  // snake_case → camelCase for wardrobe items
  const dbToClothingItem = (row: any): ClothingItem => {
    if (!row) return null as any;
    return {
      id: row.id,
      imageUrl: row.image_url ?? row.imageUrl,
      category: row.category,
      color: row.color,
      tags: row.tags ?? [],
      season: row.season,
      user_id: row.user_id,
      created_at: row.created_at,
    };
  };

  // camelCase → snake_case
  const updatesToDb = (updates: Partial<User>) => {
    const out: any = {};
    if ('name' in updates) out.name = updates.name;
    if ('email' in updates) out.email = updates.email;
    if ('measurements' in updates) out.measurements = updates.measurements;
    if ('preferences' in updates) out.preferences = updates.preferences;
    if ('hasCompletedOnboarding' in updates)
      out.has_completed_onboarding = updates.hasCompletedOnboarding;
    if ('profileImage' in updates) out.profile_image = updates.profileImage;
    return out;
  };

  // -----------------------------------------------------------------------------
  // AUTH & SUBSCRIPTIONS
  // -----------------------------------------------------------------------------
  useEffect(() => {
    let wardrobeSubscription: any = null;

    const setupUser = async (supaUser: any) => {
      if (!supaUser) {
        setUser(null);
        setWardrobe([]);
        setIsAuthenticated(false);
        setIsLoading(false);
        return;
      }

      setIsAuthenticated(true);

      const profilePromise = supabase.from('users').select('*').eq('id', supaUser.id).maybeSingle();
      const wardrobePromise = supabase.from('wardrobe').select('*').eq('user_id', supaUser.id);
      const [profileRes, wardrobeRes] = await Promise.all([profilePromise, wardrobePromise]);

      const profile = profileRes.data;
      if (!profile) {
        const fallback = supaUser.email?.split('@')[0] ?? 'User';
        const payload = { id: supaUser.id, name: fallback, email: supaUser.email, preferences: [], measurements: {}, has_completed_onboarding: false };
        await supabase.from('users').upsert(payload);
        setUser(dbToUser(payload));
      } else {
        setUser(dbToUser(profile));
      }

      setWardrobe((wardrobeRes.data ?? []).map(item => dbToClothingItem(item)));
      setIsLoading(false);

      wardrobeSubscription?.unsubscribe();
      wardrobeSubscription = supabase
        .channel(`wardrobe:${supaUser.id}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'wardrobe', filter: `user_id=eq.${supaUser.id}` },
          (payload) => {
            let record: any;
            if (payload.eventType === 'INSERT') {
              record = dbToClothingItem(payload.new);
              setWardrobe((prev) => [...prev, record]);
            } else if (payload.eventType === 'UPDATE') {
              record = dbToClothingItem(payload.new);
              setWardrobe((prev) => prev.map((i) => (i.id === record.id ? record : i)));
            } else if (payload.eventType === 'DELETE') {
              record = payload.old;
              setWardrobe((prev) => prev.filter((i) => i.id !== record.id));
            }
          }
        )
        .subscribe();
    };

    const checkInitialSession = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      await setupUser(session?.user);

      const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
        setupUser(session?.user);
      });
      return authListener.subscription;
    };

    const subscription = checkInitialSession();

    return () => {
      (async () => {
        (await subscription)?.unsubscribe();
        wardrobeSubscription?.unsubscribe();
      })();
    };
  }, []);

  // -----------------------------------------------------------------------------
  // AUTH ACTIONS
  // -----------------------------------------------------------------------------
  const login = async (email: string, password: string) => {
    setIsLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setIsLoading(false);
      throw new Error(error.message);
    }
    // Auth state change will handle the rest
    return { success: true };
  };

  const signup = async (email: string, password: string, username?: string) => {
    const { error } = await supabase.auth.signUp({ email, password });
    if (error) throw error;

    const { data: signIn } = await supabase.auth.signInWithPassword({ email, password });

    if (!signIn?.user?.id) {
      return { needsVerification: true };   // Do NOT set auth true
    }

    const userId = signIn.user.id;

    const userObj: User = {
      id: userId,
      name: username ?? email.split('@')[0],
      email,
      preferences: [],
      measurements: {},
      hasCompletedOnboarding: false,
      profileImage: null,
    };

    await supabase.from('users').upsert({
      id: userObj.id,
      name: userObj.name,
      email: userObj.email,
      preferences: [],
      measurements: {},
      has_completed_onboarding: false,
      profile_image: null,
    });

    setUser(userObj);
    setIsAuthenticated(true);
    setIsLoading(false);

    return { needsVerification: false };
  };

  const logout = async () => {
    await supabase.auth.signOut();
  };

  // -----------------------------------------------------------------------------
  // USER UPDATE
  // -----------------------------------------------------------------------------
  const updateUser = async (updates: Partial<User>) => {
    if (!user) return { success: false, error: 'No authenticated user' };
    try {
      const dbUpdates = updatesToDb(updates);
      const { error } = await supabase.from('users').update(dbUpdates).eq('id', user?.id);
      if (error) return { success: false, error: error.message };

      setUser((prev) => ({ ...prev!, ...updates }));
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  // -----------------------------------------------------------------------------
  // WARDROBE ACTIONS
  // -----------------------------------------------------------------------------
  const addToWardrobe = async (item: ClothingItem) => {
    if (!user) {
      console.error("Cannot add to wardrobe, no user is authenticated.");
      return;
    }

    // Manually map to snake_case for the database insert
    const payload = {
      image_url: item.imageUrl,
      category: item.category,
      color: item.color,
      season: item.season,
      tags: item.tags,
      user_id: user.id
    };

    const { data, error } = await supabase.from('wardrobe').insert(payload).select().single();

    if (error) {
      console.error("Error adding to wardrobe:", error);
      // Optionally, you could set a state here to show an error in the UI
      // setDbError(error.message);
    } else if (data) {
      const convertedItem = dbToClothingItem(data);
      // The real-time subscription should handle this, but we can add it here for immediate UI feedback
      setWardrobe((prev) => {
        if (prev.some(i => i.id === convertedItem.id)) return prev;
        return [...prev, convertedItem];
      });
    }
  };

  const removeFromWardrobe = async (id: string) => {
    if (!user) return;

    const { error } = await supabase
      .from('wardrobe')
      .delete()
      .eq('id', id)
      .eq('user_id', user.id);

    if (!error) {
      setWardrobe((prev) => prev.filter((i) => i.id !== id));
    }
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((f) => f !== id) : [...prev, id]
    );
  };

  // -----------------------------------------------------------------------------
  // PROVIDER OUTPUT
  // -----------------------------------------------------------------------------
  return (
    <StoreContext.Provider
      value={{
        user,
        wardrobe,
        trends,
        favorites,
        isAuthenticated,
        isLoading,
        login,
        signup,
        logout,
        updateUser,
        addToWardrobe,
        removeFromWardrobe,
        toggleFavorite,
        dbError,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside StoreProvider");
  return ctx;
};