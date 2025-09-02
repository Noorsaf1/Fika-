// Map component using Leaflet

export class MapComponent {
  constructor() {
    this.map = null;
    this.markers = [];
  }

  initialize(location, locationName = 'Din position') {
    if (this.map) {
      this.map.remove();
    }

    this.map = L.map('map').setView([location.lat, location.lng], 13);

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors'
    }).addTo(this.map);

    // Add location marker
    this.addLocationMarker(location, locationName);

    return this.map;
  }

  addLocationMarker(location, name) {
    const marker = L.marker([location.lat, location.lng])
      .addTo(this.map)
      .bindPopup(`📍 ${name}`)
      .openPopup();
    
    this.markers.push(marker);
    return marker;
  }

  addPlaceMarkers(places, onPlaceClick) {
    // Clear existing place markers (keep location markers)
    this.clearPlaceMarkers();

    places.forEach(place => {
      const marker = L.marker([place.lat, place.lng])
        .addTo(this.map)
        .bindPopup(this.createPlacePopup(place, onPlaceClick));
      
      marker.placeId = place.id;
      this.markers.push(marker);
    });
  }

  createPlacePopup(place, onPlaceClick) {
    const dietIcons = place.dietOptions ? place.dietOptions.map(option => {
      const dietIconMap = {
        'vegetarian': '🥗',
        'vegan': '🌱', 
        'glutenfree': '🌾',
        'lactosefree': '🥛',
        'organic': '🌿',
        'halal': '🕌'
      };
      return dietIconMap[option] || '';
    }).join(' ') : '';

    return `
      <div style="text-align: center; min-width: 200px;">
        <h4 style="margin: 0 0 0.5rem 0; color: var(--coffee-dark);">${place.name}</h4>
        ${place.address ? `<p style="margin: 0 0 0.5rem 0; color: var(--coffee-medium);">${place.address}</p>` : ''}
        <div style="margin: 0.5rem 0;">
          <span style="color: #ffd700;">${'★'.repeat(Math.floor(place.rating))}</span>
          <span style="color: var(--coffee-medium);"> ${place.rating}/5 (${place.reviews})</span>
        </div>
        ${place.distance ? `<p style="margin: 0.5rem 0; color: var(--sage);"><strong>${place.distance.toFixed(1)} km</strong></p>` : ''}
        ${dietIcons ? `<div style="margin: 0.5rem 0;">${dietIcons}</div>` : ''}
        <button onclick="window.fikaApp.showPlaceDetails(${place.id})" 
                style="background: var(--coffee-medium); color: white; border: none; 
                       padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
          Visa detaljer
        </button>
      </div>
    `;
  }

  clearPlaceMarkers() {
    this.markers = this.markers.filter(marker => {
      if (marker.placeId) {
        this.map.removeLayer(marker);
        return false;
      }
      return true;
    });
  }

  clearAllMarkers() {
    this.markers.forEach(marker => {
      this.map.removeLayer(marker);
    });
    this.markers = [];
  }

  updateView(location, zoom = 13) {
    if (this.map) {
      this.map.setView([location.lat, location.lng], zoom);
    }
  }

  getMap() {
    return this.map;
  }
}
