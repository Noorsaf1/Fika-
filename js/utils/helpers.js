// Helper utility functions

export class GeolocationHelper {
  static calculateDistance(lat1, lng1, lat2, lng2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = this.toRad(lat2 - lat1);
    const dLng = this.toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
            Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  static toRad(value) {
    return value * Math.PI / 180;
  }

  static isWithinSweden(lat, lng, bounds) {
    return lat >= bounds.minLat && lat <= bounds.maxLat && 
           lng >= bounds.minLng && lng <= bounds.maxLng;
  }
}

export class UIHelper {
  static showNotification(message, type = 'success') {
    const notification = document.createElement('div');
    notification.style.cssText = `
      position: fixed; top: 20px; right: 20px; z-index: 1001;
      background: ${type === 'success' ? 'var(--sage)' : 'var(--coffee-medium)'};
      color: white; padding: 1rem 1.5rem;
      border-radius: var(--radius-md); box-shadow: var(--shadow-medium);
      animation: slideIn 0.3s ease;
    `;
    notification.textContent = message;
    document.body.appendChild(notification);
    
    setTimeout(() => {
      notification.remove();
    }, 3000);
  }

  static formatAddress(tags) {
    const parts = [];
    if (tags['addr:street']) parts.push(tags['addr:street']);
    if (tags['addr:housenumber']) parts.push(tags['addr:housenumber']);
    if (tags['addr:city']) parts.push(tags['addr:city']);
    
    return parts.length > 0 ? parts.join(' ') : null;
  }

  static translateCuisine(cuisine) {
    const translations = {
      'coffee_shop': 'Kafé',
      'swedish': 'Svenskt',
      'italian': 'Italienskt',
      'pizza': 'Pizza',
      'burger': 'Hamburgare',
      'asian': 'Asiatiskt',
      'chinese': 'Kinesiskt',
      'thai': 'Thailändskt',
      'indian': 'Indiskt',
      'mexican': 'Mexikanskt',
      'french': 'Franskt',
      'american': 'Amerikanskt',
      'international': 'Internationellt'
    };
    return translations[cuisine] || null;
  }

  static debounce(func, wait) {
    let timeout;
    return function executedFunction(...args) {
      const later = () => {
        clearTimeout(timeout);
        func(...args);
      };
      clearTimeout(timeout);
      timeout = setTimeout(later, wait);
    };
  }
}

export class DataGenerator {
  static generateRandomRating() {
    return (Math.random() * 2 + 3).toFixed(1); // 3.0 - 5.0
  }

  static generatePriceRange() {
    const ranges = ['$', '$$', '$$$'];
    return ranges[Math.floor(Math.random() * ranges.length)];
  }

  static generateSpecialties(tags) {
    const specialties = [];
    const amenity = tags.amenity || tags.shop;
    
    if (amenity === 'cafe') {
      specialties.push('Kaffe', 'Te', 'Bakverk');
    } else if (amenity === 'restaurant') {
      specialties.push('Måltider', 'Lunch', 'Middag');
    } else if (amenity === 'bakery') {
      specialties.push('Färskt bröd', 'Bakverk', 'Tårtor');
    }
    
    return specialties;
  }

  static generateAmbiance() {
    const ambiances = [
      'En välkomnande och avslappnad atmosfär.',
      'Mysig miljö som inbjuder till vila och reflektion.',
      'Livlig och energisk stämning som passar alla tillfällen.',
      'Lugn och fridfull plats perfekt för fika.',
      'Modern och stilren inredning med skandinavisk känsla.'
    ];
    
    return ambiances[Math.floor(Math.random() * ambiances.length)];
  }

  static generatePrices(tags) {
    const amenity = tags.amenity || tags.shop;
    const prices = {};

    if (amenity === 'cafe') {
      prices.kaffe = Math.floor(Math.random() * 15) + 25; // 25-40 kr
      prices.cappuccino = prices.kaffe + Math.floor(Math.random() * 10) + 5;
      prices.latte = prices.cappuccino + Math.floor(Math.random() * 5);
      prices.kanelbulle = Math.floor(Math.random() * 10) + 20;
      prices.smörgås = Math.floor(Math.random() * 30) + 65;
    } else if (amenity === 'restaurant') {
      prices.lunch = Math.floor(Math.random() * 40) + 95;
      prices.huvudrätt = Math.floor(Math.random() * 80) + 145;
      prices.kaffe = Math.floor(Math.random() * 10) + 30;
      prices.efterrätt = Math.floor(Math.random() * 25) + 55;
    } else if (amenity === 'bakery') {
      prices.kanelbulle = Math.floor(Math.random() * 8) + 18;
      prices.wienerbrød = Math.floor(Math.random() * 10) + 22;
      prices.tårta = Math.floor(Math.random() * 30) + 45;
      prices.kaffe = Math.floor(Math.random() * 10) + 22;
      prices.macka = Math.floor(Math.random() * 25) + 45;
    }

    return prices;
  }
}
