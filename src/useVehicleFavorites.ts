import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

const FAVORITES_KEY = 'lustosao-vehicle-favorites-v1';

export function useVehicleFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      try {
        const saved = JSON.parse(window.localStorage.getItem(FAVORITES_KEY) || '[]');
        if (Array.isArray(saved)) setFavoriteIds(saved.filter((id): id is string => typeof id === 'string'));
      } catch { /* Favorites remain available for this visit if storage is unavailable. */ }
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded || Platform.OS !== 'web' || typeof window === 'undefined') return;
    try { window.localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds)); } catch { /* Keep the in-memory choice. */ }
  }, [favoriteIds, loaded]);

  const isFavorite = (id: string) => favoriteIds.includes(id);
  const toggleFavorite = (id: string) => setFavoriteIds(current => current.includes(id) ? current.filter(item => item !== id) : [...current, id]);

  return { favoriteIds, isFavorite, toggleFavorite };
}
