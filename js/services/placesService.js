// Places and search services

import { CONFIG } from '../config/config.js';
import { UIHelper, DataGenerator } from '../utils/helpers.js';

export class PlacesService {
  constructor() {
    this.places = [];
    this.filteredPlaces = [];
  }

  async searchNearbyPlaces(location) {
    const radius = CONFIG.DEFAULT_SEARCH_RADIUS;
    const lat = location.lat;
    const lng = location.lng;
    
    // Overpass API query for cafes, restaurants, and bakeries
    const query = `
      [out:json][timeout:25];
      (
        node["amenity"="cafe"](around:${radius},${lat},${lng});
        node["amenity"="restaurant"](around:${radius},${lat},${lng});
        node["shop"="bakery"](around:${radius},${lat},${lng});
        node["amenity"="fast_food"]["cuisine"~"coffee"](around:${radius},${lat},${lng});
      );
      out geom;
    `;

    try {
      const response = await fetch(CONFIG.OVERPASS_API_URL, {
        method: 'POST',
        body: query,
        headers: {
          'Content-Type': 'text/plain',
        },
      });

      if (!response.ok) {
        throw new Error('Failed to fetch places');
      }

      const data = await response.json();
      const processedPlaces = this.processOverpassData(data.elements);
      
      this.places = processedPlaces;
      this.filteredPlaces = [...processedPlaces];
      
      return processedPlaces;
    } catch (error) {
      console.error('Overpass API error:', error);
      return [];
    }
  }

  processOverpassData(elements) {
    const places = [];
    let id = 1;

    elements.forEach(element => {
      if (!element.tags || !element.tags.name) return;

      const address = UIHelper.formatAddress(element.tags);
      const phone = element.tags.phone;
      const hours = element.tags.opening_hours;

      const place = {
        id: id++,
        name: element.tags.name,
        lat: element.lat,
        lng: element.lon,
        address: address,
        rating: DataGenerator.generateRandomRating(),
        reviews: Math.floor(Math.random() * 200) + 10,
        tags: this.generateTags(element.tags),
        description: this.generateDescription(element.tags),
        hours: hours,
        phone: phone,
        specialties: DataGenerator.generateSpecialties(element.tags),
        ambiance: DataGenerator.generateAmbiance(),
        priceRange: DataGenerator.generatePriceRange(),
        prices: DataGenerator.generatePrices(element.tags),
        amenity: element.tags.amenity || element.tags.shop,
        dietOptions: this.generateDietOptions(element.tags)
      };

      places.push(place);
    });

    return places.slice(0, CONFIG.MAX_PLACES_LIMIT);
  }

  generateTags(tags) {
    const tagList = [];
    
    if (tags.amenity === 'cafe') tagList.push('Kafé');
    if (tags.amenity === 'restaurant') tagList.push('Restaurang');
    if (tags.shop === 'bakery') tagList.push('Bageri');
    
    if (tags.cuisine) {
      const cuisines = tags.cuisine.split(';');
      cuisines.forEach(cuisine => {
        const translated = UIHelper.translateCuisine(cuisine.trim());
        if (translated) tagList.push(translated);
      });
    }
    
    if (tags.outdoor_seating === 'yes') tagList.push('Uteservering');
    if (tags.wifi === 'yes' || tags.wifi === 'free') tagList.push('WiFi');
    if (tags.wheelchair === 'yes') tagList.push('Tillgänglig');
    
    return tagList.slice(0, 3);
  }

  generateDescription(tags) {
    const name = tags.name;
    const amenity = tags.amenity || tags.shop;
    
    if (amenity === 'cafe') {
      return `${name} är ett mysigt kafé som erbjuder en avkopplande atmosfär och goda drycker.`;
    } else if (amenity === 'restaurant') {
      return `${name} är en restaurang som serverar läckra måltider i en trevlig miljö.`;
    } else if (amenity === 'bakery') {
      return `${name} är ett bageri med färska bakverk och doftande bröd.`;
    }
    
    return `${name} är en trevlig plats att besöka för en paus från vardagen.`;
  }

  generateDietOptions(tags) {
    const dietOptions = [];
    
    // Check actual tags from OpenStreetMap
    if (tags['diet:vegetarian'] === 'yes' || tags['diet:vegetarian'] === 'only') {
      dietOptions.push('vegetarian');
    }
    if (tags['diet:vegan'] === 'yes' || tags['diet:vegan'] === 'only') {
      dietOptions.push('vegan');
    }
    if (tags['diet:gluten_free'] === 'yes') {
      dietOptions.push('glutenfree');
    }
    if (tags['diet:lactose_free'] === 'yes') {
      dietOptions.push('lactosefree');
    }
    if (tags.organic === 'yes' || tags.organic === 'only') {
      dietOptions.push('organic');
    }
    if (tags['diet:halal'] === 'yes' || tags['diet:halal'] === 'only') {
      dietOptions.push('halal');
    }

    // Add probabilistic diet options for demo
    const amenity = tags.amenity || tags.shop;
    const cuisine = tags.cuisine || '';
    
    if (amenity === 'cafe' || cuisine.includes('vegetarian')) {
      if (Math.random() > 0.7) dietOptions.push('vegetarian');
    }
    
    if (cuisine.includes('vegan') || tags.name?.toLowerCase().includes('vegan')) {
      dietOptions.push('vegan');
      if (!dietOptions.includes('vegetarian')) dietOptions.push('vegetarian');
    }

    if (amenity === 'bakery' && Math.random() > 0.8) {
      dietOptions.push('glutenfree');
    }

    if (tags.name?.toLowerCase().includes('eko') || tags.name?.toLowerCase().includes('organic')) {
      dietOptions.push('organic');
    }

    return [...new Set(dietOptions)];
  }

  filterPlacesByDiet(activeFilters) {
    if (activeFilters.size === 0) {
      this.filteredPlaces = [...this.places];
      return this.filteredPlaces;
    }

    this.filteredPlaces = this.places.filter(place => 
      Array.from(activeFilters).every(filter => 
        place.dietOptions && place.dietOptions.includes(filter)
      )
    );

    return this.filteredPlaces;
  }

  getPlaces() {
    return this.places;
  }

  getFilteredPlaces() {
    return this.filteredPlaces;
  }

  getPlaceById(id) {
    return this.places.find(place => place.id === id);
  }
}
