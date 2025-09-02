// Location and geolocation services

import { CONFIG } from '../config/config.js';
import { GeolocationHelper } from '../utils/helpers.js';

export class LocationService {
  constructor() {
    this.userLocation = null;
    this.searchLocation = null;
    this.currentSearchCity = null;
  }

  async getCurrentPosition() {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        resolve, 
        reject, 
        CONFIG.GEOLOCATION_OPTIONS
      );
    });
  }

  async findUserLocation() {
    try {
      const position = await this.getCurrentPosition();
      const location = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };

      // Check if location is within Sweden
      if (!GeolocationHelper.isWithinSweden(
        location.lat, 
        location.lng, 
        CONFIG.SWEDEN_BOUNDS
      )) {
        // Use fallback location for demo
        this.userLocation = CONFIG.FALLBACK_LOCATION;
        return { 
          ...CONFIG.FALLBACK_LOCATION, 
          isDemoMode: true 
        };
      }

      this.userLocation = location;
      return location;
    } catch (error) {
      console.error('Error getting user location:', error);
      // Fallback to Stockholm
      this.userLocation = CONFIG.FALLBACK_LOCATION;
      return { 
        ...CONFIG.FALLBACK_LOCATION, 
        isDefaultLocation: true 
      };
    }
  }

  async geocodeCity(cityName) {
    try {
      const query = `${cityName}, Sverige`;
      const response = await fetch(
        `${CONFIG.NOMINATIM_API_URL}?format=json&q=${encodeURIComponent(query)}&limit=1&countrycodes=se`,
        {
          headers: {
            'User-Agent': 'FikaDiscovery/1.0'
          }
        }
      );

      if (!response.ok) {
        throw new Error('Geocoding failed');
      }

      const data = await response.json();
      
      if (data.length === 0) {
        return null;
      }

      const result = data[0];
      const location = {
        lat: parseFloat(result.lat),
        lng: parseFloat(result.lon),
        displayName: result.display_name
      };

      this.searchLocation = location;
      this.currentSearchCity = cityName;
      
      return location;
    } catch (error) {
      console.error('Geocoding error:', error);
      return null;
    }
  }

  calculateDistancesFrom(places, fromLocation) {
    return places.map(place => ({
      ...place,
      distance: GeolocationHelper.calculateDistance(
        fromLocation.lat, fromLocation.lng,
        place.lat, place.lng
      )
    })).sort((a, b) => a.distance - b.distance);
  }

  getUserLocation() {
    return this.userLocation;
  }

  getSearchLocation() {
    return this.searchLocation;
  }

  getCurrentSearchCity() {
    return this.currentSearchCity;
  }
}
