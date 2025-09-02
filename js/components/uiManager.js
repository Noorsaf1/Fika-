// UI Manager for handling interface updates

import { UIHelper } from '../utils/helpers.js';

export class UIManager {
  constructor() {
    this.currentTab = 'discover';
  }

  updateLocationStatus(location, locationName, isVisible = true) {
    const statusEl = document.getElementById('locationStatus');
    const locationTextEl = document.getElementById('locationText');
    
    if (isVisible) {
      statusEl.style.display = 'block';
      locationTextEl.textContent = locationName;
    } else {
      statusEl.style.display = 'none';
    }
  }

  showLoadingState(message = 'Söker...') {
    const locationTextEl = document.getElementById('locationText');
    locationTextEl.textContent = message;
  }

  switchTab(tabName) {
    // Update nav buttons
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');

    // Update tab content
    document.querySelectorAll('.tab-content').forEach(tab => {
      tab.classList.remove('active');
    });
    document.getElementById(`${tabName}-tab`).classList.add('active');

    this.currentTab = tabName;
  }

  showAIThinking() {
    const aiThinkingEl = document.getElementById('aiThinking');
    const aiRecommendationEl = document.getElementById('aiRecommendation');
    
    aiThinkingEl.style.display = 'block';
    aiRecommendationEl.style.display = 'none';
  }

  showAIRecommendation(content) {
    const aiThinkingEl = document.getElementById('aiThinking');
    const aiRecommendationEl = document.getElementById('aiRecommendation');
    
    aiThinkingEl.style.display = 'none';
    aiRecommendationEl.style.display = 'block';
    aiRecommendationEl.innerHTML = content;
  }

  renderPlaces(places) {
    const placesGrid = document.getElementById('placesGrid');
    placesGrid.innerHTML = '';

    if (places.length === 0) {
      this.showEmptyPlacesState();
      return;
    }

    places.forEach((place, index) => {
      const placeCard = this.createPlaceCard(place, index);
      placesGrid.appendChild(placeCard);
    });
  }

  createPlaceCard(place, index) {
    const placeCard = document.createElement('div');
    placeCard.className = 'place-card';
    placeCard.style.animationDelay = `${(index + 1) * 0.1}s`;
    placeCard.onclick = () => window.fikaApp.showPlaceDetails(place.id);

    const isFavorite = window.fikaApp.isFavorite(place.id);
    const distanceText = place.distance ? 
      `<span class="distance-badge">${place.distance.toFixed(1)} km</span>` : '';

    placeCard.innerHTML = `
      <button class="favorite-btn ${isFavorite ? 'active' : ''}" 
              onclick="event.stopPropagation(); window.fikaApp.toggleFavorite(${place.id})">
        ${isFavorite ? '❤️' : '🤍'}
      </button>
      <div class="place-image">☕</div>
      <div class="place-info">
        <div style="display: flex; justify-content: space-between; align-items: start; margin-bottom: 0.5rem;">
          <h3 class="place-name">${place.name}</h3>
          ${distanceText}
        </div>
        ${place.address ? `<p class="place-address">${place.address}</p>` : ''}
        <div class="place-rating">
          <span class="stars">${'★'.repeat(Math.floor(place.rating))}</span>
          <span class="rating-text">${place.rating}/5 (${place.reviews} recensioner)</span>
        </div>
        <div class="place-tags">
          ${place.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
          ${place.dietOptions && place.dietOptions.length > 0 ? 
            place.dietOptions.map(option => {
              const dietLabels = {
                'vegetarian': '🥗 Vegetarisk',
                'vegan': '🌱 Vegansk', 
                'glutenfree': '🌾 Glutenfri',
                'lactosefree': '🥛 Laktosfri',
                'organic': '🌿 Ekologisk',
                'halal': '🕌 Halal'
              };
              return `<span class="tag diet-tag">${dietLabels[option] || option}</span>`;
            }).join('') : ''
          }
        </div>
        ${place.prices ? `
          <div class="price-preview" style="margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--cream-dark);">
            <div style="display: flex; align-items: center; gap: 0.5rem; margin-bottom: 0.5rem;">
              <span style="font-weight: var(--font-weight-semibold); color: var(--coffee-dark); font-size: 0.9rem;">💰 Priser:</span>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
              ${Object.entries(place.prices).slice(0, 3).map(([item, price]) => 
                `<span class="price-tag">${item} ${price} kr</span>`
              ).join('')}
            </div>
          </div>
        ` : ''}
      </div>
    `;

    return placeCard;
  }

  showEmptyPlacesState(message = null) {
    const placesGrid = document.getElementById('placesGrid');
    const defaultMessage = `
      <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
        <span class="empty-icon">📍</span>
        <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Hitta Fikar i Din Närhet</h3>
        <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
          Aktivera platsdelning för att upptäcka riktiga fikar och restauranger nära dig
        </p>
        <button onclick="window.fikaApp.findNearbyFika()" class="cta-button">
          <span class="location-icon">📍</span>
          Hitta Fik Nära Mig
        </button>
      </div>
    `;
    
    placesGrid.innerHTML = message || defaultMessage;
  }

  showErrorState(errorMessage) {
    const placesGrid = document.getElementById('placesGrid');
    placesGrid.innerHTML = `
      <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
        <span class="empty-icon">⚠️</span>
        <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Något gick fel</h3>
        <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
          ${errorMessage}
        </p>
        <button onclick="window.fikaApp.findNearbyFika()" class="cta-button">
          <span class="location-icon">🔄</span>
          Försök igen
        </button>
      </div>
    `;
  }

  showModal(content) {
    const modal = document.getElementById('fikaModal');
    const modalBody = document.getElementById('modalBody');
    
    modalBody.innerHTML = content;
    modal.style.display = 'block';
  }

  hideModal() {
    const modal = document.getElementById('fikaModal');
    modal.style.display = 'none';
  }

  updateProfileStats(visitedCount, favoritesCount) {
    document.getElementById('visitedCount').textContent = visitedCount;
    document.getElementById('favoritesCount').textContent = favoritesCount;
  }

  renderFavorites(favoritePlaces) {
    const favoritesList = document.getElementById('favoritesList');
    
    if (favoritePlaces.length === 0) {
      favoritesList.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon">💝</span>
          <p>Inga favoriter än. Börja upptäcka fantastiska fik!</p>
        </div>
      `;
      return;
    }

    favoritesList.innerHTML = `
      <div class="places-grid">
        ${favoritePlaces.map(place => `
          <div class="place-card" onclick="window.fikaApp.showPlaceDetails(${place.id})">
            <button class="favorite-btn active" 
                    onclick="event.stopPropagation(); window.fikaApp.toggleFavorite(${place.id})">
              ❤️
            </button>
            <div class="place-image">☕</div>
            <div class="place-info">
              <h3 class="place-name">${place.name}</h3>
              ${place.address ? `<p class="place-address">${place.address}</p>` : ''}
              <div class="place-rating">
                <span class="stars">${'★'.repeat(Math.floor(place.rating))}</span>
                <span class="rating-text">${place.rating}/5</span>
              </div>
              <div class="place-tags">
                ${place.tags.map(tag => `<span class="tag">${tag}</span>`).join('')}
              </div>
            </div>
          </div>
        `).join('')}
      </div>
    `;
  }
}
