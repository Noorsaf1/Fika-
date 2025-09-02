// Main Application Class - Modular Swedish Fika Discovery Platform

import { CONFIG } from './config/config.js';
import { StorageManager } from './utils/storage.js';
import { UIHelper } from './utils/helpers.js';
import { LocationService } from './services/locationService.js';
import { PlacesService } from './services/placesService.js';
import { MapComponent } from './components/mapComponent.js';
import { UIManager } from './components/uiManager.js';

class FikaDiscovery {
  constructor() {
    this.locationService = new LocationService();
    this.placesService = new PlacesService();
    this.mapComponent = new MapComponent();
    this.uiManager = new UIManager();
    
    this.favorites = StorageManager.get(CONFIG.STORAGE_KEYS.favorites, []);
    this.visitedPlaces = StorageManager.get(CONFIG.STORAGE_KEYS.visited, []);
    this.activeDietFilters = new Set();
    
    this.init();
  }

  init() {
    this.setupEventListeners();
    this.uiManager.updateProfileStats(this.visitedPlaces.length, this.favorites.length);
    this.uiManager.renderFavorites(this.getFavoritePlaces());
    this.uiManager.showEmptyPlacesState();
  }

  setupEventListeners() {
    // Navigation tabs
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', (e) => this.uiManager.switchTab(e.target.dataset.tab));
    });

    // Find fika button
    document.getElementById('findFikaBtn').addEventListener('click', () => this.findNearbyFika());

    // City search
    document.getElementById('citySearchBtn').addEventListener('click', () => this.searchInCity());
    document.getElementById('citySearchInput').addEventListener('keypress', (e) => {
      if (e.key === 'Enter') this.searchInCity();
    });

    // Popular city chips
    document.querySelectorAll('.city-chip').forEach(chip => {
      chip.addEventListener('click', (e) => {
        const city = e.target.dataset.city;
        document.getElementById('citySearchInput').value = city;
        this.searchInCity();
      });
    });

    // Diet filters
    document.querySelectorAll('.diet-checkbox').forEach(checkbox => {
      checkbox.addEventListener('change', (e) => this.handleDietFilterChange(e));
    });

    // Clear filters button
    document.getElementById('clearFiltersBtn').addEventListener('click', () => this.clearAllFilters());

    // Modal close
    document.getElementById('closeModal').addEventListener('click', () => this.uiManager.hideModal());
    document.getElementById('fikaModal').addEventListener('click', (e) => {
      if (e.target.id === 'fikaModal') this.uiManager.hideModal();
    });
  }

  async findNearbyFika() {
    this.uiManager.updateLocationStatus(null, 'Söker din position...', true);
    this.uiManager.showLoadingState('Söker din position...');

    try {
      const location = await this.locationService.findUserLocation();
      
      let locationName = 'Din position';
      if (location.isDemoMode) {
        locationName = 'Stockholm, Sverige (demo läge)';
      } else if (location.isDefaultLocation) {
        locationName = 'Stockholm, Sverige (standard läge)';
      }

      this.uiManager.updateLocationStatus(location, locationName, true);
      
      // Load real places
      await this.loadPlacesForLocation(location, locationName);
      
    } catch (error) {
      console.error('Error finding nearby fika:', error);
      this.uiManager.showErrorState('Kunde inte hitta din position. Försök igen.');
    }
  }

  async searchInCity() {
    const cityInput = document.getElementById('citySearchInput');
    const cityName = cityInput.value.trim();
    
    if (!cityName) {
      UIHelper.showNotification('Vänligen ange en stad att söka i', 'error');
      return;
    }

    this.uiManager.updateLocationStatus(null, `Söker i ${cityName}...`, true);

    try {
      const coordinates = await this.locationService.geocodeCity(cityName);
      
      if (!coordinates) {
        this.uiManager.updateLocationStatus(null, `Kunde inte hitta ${cityName}. Försök med en annan stad.`, true);
        return;
      }

      await this.loadPlacesForLocation(coordinates, cityName);
      
    } catch (error) {
      console.error('Error searching in city:', error);
      this.uiManager.updateLocationStatus(null, `Fel vid sökning i ${cityName}. Försök igen.`, true);
    }
  }

  async loadPlacesForLocation(location, locationName) {
    this.uiManager.showLoadingState(`Söker fikar i ${locationName}...`);
    
    try {
      const places = await this.placesService.searchNearbyPlaces(location);
      
      if (places.length === 0) {
        this.showNoPlacesFound(locationName);
        return;
      }

      // Calculate distances and sort by distance
      const placesWithDistance = this.locationService.calculateDistancesFrom(places, location);
      this.placesService.places = placesWithDistance;
      this.placesService.filteredPlaces = [...placesWithDistance];
      
      this.uiManager.renderPlaces(placesWithDistance);
      this.mapComponent.initialize(location, locationName);
      this.mapComponent.addPlaceMarkers(placesWithDistance, (id) => this.showPlaceDetails(id));
      this.generateUserReviews(locationName, placesWithDistance[0]);
      
      this.uiManager.updateLocationStatus(location, `Hittade ${places.length} platser i ${locationName}`, true);
      
    } catch (error) {
      console.error('Error loading places:', error);
      this.uiManager.showErrorState('Det gick inte att hämta platser just nu. Kontrollera din internetanslutning och försök igen.');
    }
  }

  showNoPlacesFound(locationName) {
    this.uiManager.showEmptyPlacesState(`
      <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
        <span class="empty-icon">🔍</span>
        <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Inga platser hittades i ${locationName}</h3>
        <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
          Det finns inga fikar eller restauranger registrerade i ${locationName} just nu.
          Prova att söka i en annan stad.
        </p>
        <button onclick="window.fikaApp.findNearbyFika()" class="cta-button">
          <span class="location-icon">🔄</span>
          Ny sökning
        </button>
      </div>
    `);

    this.uiManager.showAIRecommendation(`
      <div style="text-align: center;">
        <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">🤖 AI Rekommendation</h4>
        <p>Inga platser hittades i ${locationName}. Prova att söka i en annan svensk stad som Stockholm, Göteborg eller Malmö.</p>
      </div>
    `);
  }

  generateUserReviews(locationName, topPlace) {
    this.uiManager.showAIThinking();

    setTimeout(() => {
      if (!topPlace) {
        this.uiManager.showAIRecommendation(`
          <div style="text-align: center;">
            <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💭 Användarrecensioner</h4>
            <p>Sök efter platser för att se vad andra besökare tycker!</p>
          </div>
        `);
        return;
      }

      const reviews = this.getRandomReviewsForPlace(topPlace);
      const reviewContent = this.createReviewContent(topPlace, reviews);
      this.uiManager.showAIRecommendation(reviewContent);
    }, 2000);
  }

  getRandomReviewsForPlace(place) {
    const reviewTemplates = {
      names: ['Anna L.', 'Erik M.', 'Lisa K.', 'Johan S.', 'Maria P.'],
      avatars: ['👩‍💼', '👨‍💻', '👩‍🎨', '👨‍🍳', '👩‍🔬'],
      comments: [
        'Fantastisk atmosfär och riktigt gott kaffe! Kommer definitivt tillbaka.',
        'Mysig plats med bra service. Kanelbullarna var världsklass!',
        'Perfekt för en lugn fika. Personalen var så trevlig och hjälpsam.',
        'Lite dyrt men kvaliteten är värd det. Rekommenderar starkt!',
        'Bästa kaffet i området. Alltid färskt och välbryggd.'
      ],
      timeOptions: ['2 dagar sedan', '1 vecka sedan', '3 dagar sedan', '5 dagar sedan']
    };

    const numReviews = Math.min(2, Math.max(1, Math.floor(Math.random() * 3) + 1));
    const reviews = [];

    for (let i = 0; i < numReviews; i++) {
      const nameIndex = Math.floor(Math.random() * reviewTemplates.names.length);
      reviews.push({
        name: reviewTemplates.names[nameIndex],
        avatar: reviewTemplates.avatars[nameIndex],
        rating: Math.floor(Math.random() * 2) + 4,
        comment: reviewTemplates.comments[Math.floor(Math.random() * reviewTemplates.comments.length)],
        timeAgo: reviewTemplates.timeOptions[Math.floor(Math.random() * reviewTemplates.timeOptions.length)]
      });
    }

    return reviews;
  }

  createReviewContent(place, reviews) {
    return `
      <div style="text-align: left;">
        <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💭 Vad folk tycker om ${place.name}</h4>
        
        <div style="max-height: 250px; overflow-y: auto;">
          ${reviews.map(review => `
            <div style="margin-bottom: 1rem; padding: 0.75rem; background: var(--cream); border-radius: var(--radius-md); border-left: 3px solid var(--sage);">
              <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.25rem;">
                <div style="display: flex; align-items: center; gap: 0.5rem;">
                  <span style="font-size: 1.2rem;">${review.avatar}</span>
                  <strong style="color: var(--coffee-dark); font-size: 0.9rem;">${review.name}</strong>
                </div>
                <span style="color: #ffd700; font-size: 0.8rem;">${'★'.repeat(review.rating)}</span>
              </div>
              <p style="color: var(--charcoal); font-style: italic; font-size: 0.9rem; margin: 0;">
                "${review.comment}"
              </p>
            </div>
          `).join('')}
        </div>
        
        <div style="text-align: center; margin-top: 1rem;">
          <button onclick="window.fikaApp.showPlaceDetails(${place.id})" 
                  style="background: var(--sage); color: white; border: none; padding: 0.5rem 1rem; 
                         border-radius: var(--radius-md); cursor: pointer;">
            Se alla recensioner →
          </button>
        </div>
      </div>
    `;
  }

  handleDietFilterChange(event) {
    const filterId = event.target.id;
    
    if (event.target.checked) {
      this.activeDietFilters.add(filterId);
    } else {
      this.activeDietFilters.delete(filterId);
    }

    this.applyDietFilters();
  }

  applyDietFilters() {
    if (this.placesService.getPlaces().length === 0) return;

    const filteredPlaces = this.placesService.filterPlacesByDiet(this.activeDietFilters);
    
    if (filteredPlaces.length === 0) {
      this.showNoFilteredPlaces();
    } else {
      this.uiManager.renderPlaces(filteredPlaces);
      this.mapComponent.addPlaceMarkers(filteredPlaces, (id) => this.showPlaceDetails(id));
    }
  }

  showNoFilteredPlaces() {
    const filterNames = Array.from(this.activeDietFilters).map(filter => {
      const filterMap = {
        'vegetarian': 'vegetariska',
        'vegan': 'veganska', 
        'glutenfree': 'glutenfria',
        'lactosefree': 'laktosfria',
        'organic': 'ekologiska',
        'halal': 'halal'
      };
      return filterMap[filter] || filter;
    }).join(', ');

    this.uiManager.showEmptyPlacesState(`
      <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
        <span class="empty-icon">🍽️</span>
        <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Inga platser med ${filterNames} alternativ</h3>
        <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
          Tyvärr finns inga platser som matchar dina kostpreferenser just nu.
          Prova att ta bort några filter eller sök i en annan område.
        </p>
        <button onclick="window.fikaApp.clearAllFilters()" class="cta-button">
          <span class="location-icon">🔄</span>
          Rensa filter
        </button>
      </div>
    `);
  }

  clearAllFilters() {
    document.querySelectorAll('.diet-checkbox').forEach(checkbox => {
      checkbox.checked = false;
    });

    this.activeDietFilters.clear();

    if (this.placesService.getPlaces().length > 0) {
      this.applyDietFilters();
    }
  }

  showPlaceDetails(placeId) {
    const place = this.placesService.getPlaceById(placeId);
    if (!place) return;

    const isFavorite = this.favorites.includes(place.id);
    const modalContent = this.createPlaceDetailsModal(place, isFavorite);
    this.uiManager.showModal(modalContent);
  }

  createPlaceDetailsModal(place, isFavorite) {
    return `
      <div class="place-details">
        <div class="place-header" style="text-align: center; margin-bottom: 2rem;">
          <div style="font-size: 4rem; margin-bottom: 1rem;">☕</div>
          <h2 style="color: var(--coffee-dark); margin-bottom: 0.5rem;">${place.name}</h2>
          ${place.address ? `<p style="color: var(--coffee-medium); margin-bottom: 1rem;">${place.address}</p>` : ''}
          <div style="display: flex; justify-content: center; align-items: center; gap: 1rem; flex-wrap: wrap;">
            <div class="place-rating">
              <span class="stars">${'★'.repeat(Math.floor(place.rating))}</span>
              <span class="rating-text">${place.rating}/5 (${place.reviews} recensioner)</span>
            </div>
            ${place.distance ? `<span class="distance-badge">${place.distance.toFixed(1)} km från dig</span>` : ''}
            <span class="tag">${place.priceRange}</span>
          </div>
        </div>

        <div style="margin-bottom: 2rem;">
          <p style="font-size: 1.1rem; line-height: 1.6; color: var(--charcoal);">${place.description}</p>
        </div>

        ${place.specialties ? `
        <div style="margin-bottom: 2rem;">
          <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">✨ Specialiteter</h4>
          <div class="place-tags">
            ${place.specialties.map(specialty => `<span class="tag">${specialty}</span>`).join('')}
          </div>
        </div>
        ` : ''}

        <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
          <button onclick="window.fikaApp.toggleFavorite(${place.id}); window.fikaApp.showPlaceDetails(${place.id})" 
                  style="background: ${isFavorite ? 'var(--sage)' : 'var(--cream)'}; 
                         color: ${isFavorite ? 'white' : 'var(--coffee-dark)'}; 
                         border: 2px solid var(--sage); padding: 0.75rem 1.5rem; 
                         border-radius: var(--radius-md); cursor: pointer; font-weight: 500;">
            ${isFavorite ? '❤️ Ta bort från favoriter' : '🤍 Lägg till i favoriter'}
          </button>
          <button onclick="window.fikaApp.markAsVisited(${place.id})" 
                  style="background: var(--coffee-medium); color: white; border: none; 
                         padding: 0.75rem 1.5rem; border-radius: var(--radius-md); 
                         cursor: pointer; font-weight: 500;">
            ✓ Markera som besökt
          </button>
        </div>
      </div>
    `;
  }

  toggleFavorite(placeId) {
    const index = this.favorites.indexOf(placeId);
    if (index > -1) {
      this.favorites.splice(index, 1);
    } else {
      this.favorites.push(placeId);
    }
    
    StorageManager.set(CONFIG.STORAGE_KEYS.favorites, this.favorites);
    this.uiManager.renderPlaces(this.placesService.getFilteredPlaces());
    this.uiManager.renderFavorites(this.getFavoritePlaces());
    this.uiManager.updateProfileStats(this.visitedPlaces.length, this.favorites.length);
  }

  markAsVisited(placeId) {
    if (!this.visitedPlaces.includes(placeId)) {
      this.visitedPlaces.push(placeId);
      StorageManager.set(CONFIG.STORAGE_KEYS.visited, this.visitedPlaces);
      this.uiManager.updateProfileStats(this.visitedPlaces.length, this.favorites.length);
    }
    
    UIHelper.showNotification('✓ Markerat som besökt!');
  }

  getFavoritePlaces() {
    return this.placesService.getPlaces().filter(place => this.favorites.includes(place.id));
  }

  isFavorite(placeId) {
    return this.favorites.includes(placeId);
  }
}

// Initialize the app
const fikaApp = new FikaDiscovery();

// Make it globally available for HTML onclick handlers
window.fikaApp = fikaApp;

// Add some CSS animations
const style = document.createElement('style');
style.textContent = `
  @keyframes slideIn {
    from { transform: translateX(100%); opacity: 0; }
    to { transform: translateX(0); opacity: 1; }
  }
`;
document.head.appendChild(style);
