// Configuration settings for Fika Discovery Platform

export const CONFIG = {
  // API endpoints
  OVERPASS_API_URL: 'https://overpass-api.de/api/interpreter',
  NOMINATIM_API_URL: 'https://nominatim.openstreetmap.org/search',
  
  // Search parameters
  DEFAULT_SEARCH_RADIUS: 5000, // 5km in meters
  MAX_PLACES_LIMIT: 20,
  
  // Fallback location (Stockholm)
  FALLBACK_LOCATION: {
    lat: 59.3293,
    lng: 18.0686,
    name: 'Stockholm, Sverige'
  },
  
  // Geolocation options
  GEOLOCATION_OPTIONS: {
    enableHighAccuracy: true,
    timeout: 10000,
    maximumAge: 300000 // 5 minutes
  },
  
  // Sweden geographic bounds for validation
  SWEDEN_BOUNDS: {
    minLat: 55,
    maxLat: 69,
    minLng: 11,
    maxLng: 24
  },
  
  // Animation delays
  ANIMATION_DELAYS: {
    button: 1000,
    filters: 1500,
    cards: 100
  },
  
  // Local storage keys
  STORAGE_KEYS: {
    favorites: 'fikaFavorites',
    visited: 'fikaVisited',
    preferences: 'userPreferences'
  }
};
