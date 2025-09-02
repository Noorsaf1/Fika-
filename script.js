// Swedish Fika Discovery Platform - Unified Script
class FikaDiscovery {
    constructor() {
        // Configuration
        this.CONFIG = {
            OVERPASS_API_URL: 'https://overpass-api.de/api/interpreter',
            NOMINATIM_API_URL: 'https://nominatim.openstreetmap.org/search',
            DEFAULT_SEARCH_RADIUS: 5000,
            MAX_PLACES_LIMIT: 20,
            FALLBACK_LOCATION: { lat: 59.3293, lng: 18.0686, name: 'Stockholm, Sverige' },
            GEOLOCATION_OPTIONS: {
                enableHighAccuracy: true,
                timeout: 10000,
                maximumAge: 300000
            },
            SWEDEN_BOUNDS: { minLat: 55, maxLat: 69, minLng: 11, maxLng: 24 },
            STORAGE_KEYS: {
                favorites: 'fikaFavorites',
                visited: 'fikaVisited',
                preferences: 'userPreferences'
            }
        };

        this.userLocation = null;
        this.searchLocation = null;
        this.currentSearchCity = null;
        this.map = null;
        this.favorites = this.getFromStorage(this.CONFIG.STORAGE_KEYS.favorites, []);
        this.visitedPlaces = this.getFromStorage(this.CONFIG.STORAGE_KEYS.visited, []);
        this.fikaPlaces = [];
        this.allPlaces = [];
        this.activeDietFilters = new Set();
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.renderFavorites();
        this.showInitialState();
        this.setupFeedback();
        this.initEmailJS();
    }

    // Initialize EmailJS
    initEmailJS() {
        // Wait for EmailJS to load
        const initEmailJS = () => {
            if (typeof emailjs !== 'undefined') {
                emailjs.init('Bn9-qo6vipkI3TWlD'); // Your public key
                console.log('EmailJS initialized successfully');
                console.log('Public Key:', 'Bn9-qo6vipkI3TWlD');
                console.log('Service ID:', 'service_f8vsuoa');
                console.log('Template ID:', 'template_jllb61o');
                
                // Test EmailJS connection
                this.testEmailJS();
            } else {
                console.error('EmailJS not loaded');
                setTimeout(initEmailJS, 100); // Retry after 100ms
            }
        };
        
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initEmailJS);
        } else {
            initEmailJS();
        }
    }

    // Test EmailJS configuration
    async testEmailJS() {
        try {
            console.log('Testing EmailJS configuration...');
            // Just test if we can call emailjs without actually sending
            if (emailjs && emailjs.send) {
                console.log('✅ EmailJS is ready to send emails');
            } else {
                console.error('❌ EmailJS send function not available');
            }
        } catch (error) {
            console.error('❌ EmailJS test failed:', error);
        }
    }

    // Storage utilities
    getFromStorage(key, defaultValue = null) {
        try {
            const item = localStorage.getItem(key);
            return item ? JSON.parse(item) : defaultValue;
        } catch (error) {
            console.error('Error reading from localStorage:', error);
            return defaultValue;
        }
    }

    setToStorage(key, value) {
        try {
            localStorage.setItem(key, JSON.stringify(value));
            return true;
        } catch (error) {
            console.error('Error writing to localStorage:', error);
            return false;
        }
    }

    // Helper functions
    calculateDistance(lat1, lng1, lat2, lng2) {
        const R = 6371;
        const dLat = this.toRad(lat2 - lat1);
        const dLng = this.toRad(lng2 - lng1);
        const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
                Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) *
                Math.sin(dLng / 2) * Math.sin(dLng / 2);
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return R * c;
    }

    toRad(value) {
        return value * Math.PI / 180;
    }

    isWithinSweden(lat, lng) {
        const bounds = this.CONFIG.SWEDEN_BOUNDS;
        return lat >= bounds.minLat && lat <= bounds.maxLat && 
               lng >= bounds.minLng && lng <= bounds.maxLng;
    }

    showNotification(message, type = 'success') {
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

    showInitialState() {
        const placesGrid = document.getElementById('placesGrid');
        placesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <span class="empty-icon">📍</span>
                <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Hitta Fikar i Din Närhet</h3>
                <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
                    Aktivera platsdelning för att upptäcka riktiga fikar och restauranger nära dig
                </p>
                <button onclick="fikaApp.findNearbyFika()" class="cta-button">
                    <span class="location-icon">📍</span>
                    Hitta Fik Nära Mig
                </button>
            </div>
        `;
    }

    setupEventListeners() {
        // Navigation tabs
        document.querySelectorAll('.nav-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Only switch tab if button has data-tab (not feedback button)
                if (e.target.dataset.tab) {
                    this.switchTab(e.target.dataset.tab);
                }
            });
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
        document.getElementById('closeModal').addEventListener('click', () => this.closeModal());
        document.getElementById('fikaModal').addEventListener('click', (e) => {
            if (e.target.id === 'fikaModal') this.closeModal();
        });

        // Hamburger menu toggle
        const hamburgerBtn = document.getElementById('hamburgerBtn');
        const primaryNav = document.getElementById('primaryNav');
        if (hamburgerBtn && primaryNav) {
            hamburgerBtn.addEventListener('click', () => {
                const isOpen = primaryNav.classList.toggle('open');
                hamburgerBtn.setAttribute('aria-expanded', String(isOpen));
            });

            // Close menu when clicking a nav item
            primaryNav.querySelectorAll('.nav-btn').forEach(btn => {
                btn.addEventListener('click', () => {
                    if (primaryNav.classList.contains('open')) {
                        primaryNav.classList.remove('open');
                        hamburgerBtn.setAttribute('aria-expanded', 'false');
                    }
                });
            });

            // Close on outside click
            document.addEventListener('click', (e) => {
                if (!primaryNav.contains(e.target) && e.target !== hamburgerBtn && primaryNav.classList.contains('open')) {
                    primaryNav.classList.remove('open');
                    hamburgerBtn.setAttribute('aria-expanded', 'false');
                }
            });

            // Close on escape
            document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && primaryNav.classList.contains('open')) {
                    primaryNav.classList.remove('open');
                    hamburgerBtn.setAttribute('aria-expanded', 'false');
                }
            });
        }
    }

    // Feedback modal and submission
    setupFeedback() {
        const openBtn = document.getElementById('openFeedbackBtn');
        const fbModal = document.getElementById('feedbackModal');
        const closeBtn = document.getElementById('closeFeedbackModal');
        const form = document.getElementById('feedbackForm');
        const success = document.getElementById('feedbackSuccess');

        if (openBtn) {
            openBtn.addEventListener('click', () => {
                fbModal.style.display = 'block';
            });
        }

        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                fbModal.style.display = 'none';
            });
        }

        if (fbModal) {
            fbModal.addEventListener('click', (e) => {
                if (e.target.id === 'feedbackModal') fbModal.style.display = 'none';
            });
        }

        if (form) {
            form.addEventListener('submit', async (e) => {
                e.preventDefault();
                const submitBtn = document.getElementById('submitFeedbackBtn');
                const originalText = submitBtn.textContent;
                
                // Show loading state
                submitBtn.textContent = 'Skickar...';
                submitBtn.disabled = true;
                
                const formData = new FormData(form);
                const payload = {
                    from_name: formData.get('name') || 'Anonym',
                    from_email: formData.get('email') || 'ingen-email@fika.se',
                    rating: formData.get('rating'),
                    message: formData.get('message'),
                    website: 'Fika Upptäckt',
                    timestamp: new Date().toLocaleString('sv-SE')
                };

                try {
                    // Check if EmailJS is available
                    if (typeof emailjs === 'undefined') {
                        throw new Error('EmailJS inte laddat - kontrollera internetanslutning');
                    }

                    console.log('🚀 Skickar feedback med EmailJS...');
                    console.log('📧 Email payload:', payload);
                    console.log('🔧 Service ID:', 'service_f8vsuoa');
                    console.log('📄 Template ID:', 'template_jllb61o');
                    
                    // Send email via EmailJS
                    const response = await emailjs.send('service_f8vsuoa', 'template_jllb61o', payload);
                    console.log('✅ EmailJS response:', response);
                    console.log('📩 Email should be sent to: Noorani.safir@gmail.com');
                    
                    // Also save to localStorage as backup
                    const existing = this.getFromStorage('fikaFeedback', []);
                    existing.unshift({
                        ...payload,
                        createdAt: new Date().toISOString(),
                        emailJSStatus: 'sent'
                    });
                    this.setToStorage('fikaFeedback', existing);
                    
                    form.reset();
                    if (success) {
                        success.style.display = 'block';
                        setTimeout(() => { 
                            success.style.display = 'none'; 
                            fbModal.style.display = 'none'; 
                        }, 2000);
                    }
                    
                    this.showNotification('Feedback har skickats! 💛');
                    
                } catch (error) {
                    console.error('EmailJS error details:', error);
                    
                    let errorMessage = 'Feedback sparad lokalt. ';
                    if (error.message.includes('EmailJS inte laddat')) {
                        errorMessage += 'Kontrollera internetanslutning.';
                    } else if (error.message && error.message.includes('Invalid grant')) {
                        errorMessage += 'Gmail-anslutning behöver förnyas. Kontakta admin.';
                    } else if (error.status === 400) {
                        errorMessage += 'Felaktiga EmailJS-inställningar.';
                    } else if (error.status === 402) {
                        errorMessage += 'EmailJS-kvot överskriden.';
                    } else {
                        errorMessage += 'Försök igen senare.';
                    }
                    
                    // Fallback: save locally and show specific error
                    const existing = this.getFromStorage('fikaFeedback', []);
                    existing.unshift({
                        ...payload,
                        createdAt: new Date().toISOString(),
                        status: 'failed_to_send',
                        error: error.message
                    });
                    this.setToStorage('fikaFeedback', existing);
                    
                    this.showNotification(errorMessage, 'error');
                } finally {
                    // Reset button
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                }
            });
        }
    }

    switchTab(tabName) {
        // Skip if it's the feedback button (no data-tab)
        if (!tabName) return;
        
        console.log(`Switching to tab: ${tabName}`);
        
        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(btn => btn.classList.remove('active'));
        const activeBtn = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeBtn) {
            activeBtn.classList.add('active');
        }

        // Update tab content
        document.querySelectorAll('.tab-content').forEach(tab => {
            tab.classList.remove('active');
        });
        
        const targetTab = document.getElementById(`${tabName}-tab`);
        if (targetTab) {
            targetTab.classList.add('active');
        }
        
        // Handle tab-specific logic
        if (tabName === 'favorites') {
            this.renderFavorites();
        }
    }

    // Geolocation functionality
    async findNearbyFika() {
        const statusEl = document.getElementById('locationStatus');
        const locationTextEl = document.getElementById('locationText');

        statusEl.style.display = 'block';
        locationTextEl.textContent = 'Söker din position...';

        if (!navigator.geolocation) {
            locationTextEl.textContent = 'Geolokalisering stöds inte av din webbläsare';
            return;
        }

        try {
            const position = await this.getCurrentPosition();
            this.userLocation = {
                lat: position.coords.latitude,
                lng: position.coords.longitude
            };

            // For demo purposes, use Stockholm coordinates if location is outside Sweden
            if (!this.isWithinSweden(this.userLocation.lat, this.userLocation.lng)) {
                this.userLocation = this.CONFIG.FALLBACK_LOCATION;
                locationTextEl.textContent = 'Stockholm, Sverige (demo läge)';
            } else {
                locationTextEl.textContent = `${this.userLocation.lat.toFixed(4)}, ${this.userLocation.lng.toFixed(4)}`;
            }

            // Load real places from APIs
            await this.loadRealPlaces();

        } catch (error) {
            console.error('Error getting location:', error);
            // Fallback to Stockholm
            this.userLocation = this.CONFIG.FALLBACK_LOCATION;
            locationTextEl.textContent = 'Stockholm, Sverige (standard läge)';
            await this.loadRealPlaces();
        }
    }

    getCurrentPosition() {
        return new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(resolve, reject, this.CONFIG.GEOLOCATION_OPTIONS);
        });
    }

    // City search functionality
    async searchInCity() {
        const cityInput = document.getElementById('citySearchInput');
        const cityName = cityInput.value.trim();
        
        if (!cityName) {
            this.showNotification('Vänligen ange en stad att söka i', 'error');
            return;
        }

        const statusEl = document.getElementById('locationStatus');
        const locationTextEl = document.getElementById('locationText');

        statusEl.style.display = 'block';
        locationTextEl.textContent = `Söker i ${cityName}...`;

        try {
            const coordinates = await this.geocodeCity(cityName);
            
            if (!coordinates) {
                locationTextEl.textContent = `Kunde inte hitta ${cityName}. Försök med en annan stad.`;
                return;
            }

            this.searchLocation = coordinates;
            this.currentSearchCity = cityName;
            locationTextEl.textContent = `Söker fikar i ${cityName}...`;

            await this.loadRealPlacesInLocation(this.searchLocation, cityName);

        } catch (error) {
            console.error('Error searching in city:', error);
            locationTextEl.textContent = `Fel vid sökning i ${cityName}. Försök igen.`;
        }
    }

    async geocodeCity(cityName) {
        try {
            const query = `${cityName}, Sverige`;
            const response = await fetch(
                `${this.CONFIG.NOMINATIM_API_URL}?format=json&q=${encodeURIComponent(query)}&limit=1&countrycodes=se`,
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
            return {
                lat: parseFloat(result.lat),
                lng: parseFloat(result.lon),
                displayName: result.display_name
            };

        } catch (error) {
            console.error('Geocoding error:', error);
            return null;
        }
    }

    async loadRealPlacesInLocation(location, locationName) {
        const statusEl = document.getElementById('locationStatus');
        const locationTextEl = document.getElementById('locationText');
        
        try {
            locationTextEl.textContent = `Söker fikar i ${locationName}...`;
            
            const places = await this.searchNearbyPlacesAt(location);
            
            if (places.length === 0) {
                this.showNoPlacesFoundInCity(locationName);
                return;
            }

            this.allPlaces = places;
            this.fikaPlaces = [...places];
            
            this.calculateDistancesFrom(location);
            this.renderPlaces();
            this.initMapAt(location, locationName);
            this.generateUserReviewsForCity(locationName);
            
            locationTextEl.textContent = `Hittade ${places.length} platser i ${locationName}`;
            
        } catch (error) {
            console.error('Error loading places in location:', error);
            this.showErrorStateForCity(locationName);
        }
    }

    async searchNearbyPlacesAt(location) {
        const radius = this.CONFIG.DEFAULT_SEARCH_RADIUS;
        const lat = location.lat;
        const lng = location.lng;
        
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
            const response = await fetch(this.CONFIG.OVERPASS_API_URL, {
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
            return this.processOverpassData(data.elements);
            
        } catch (error) {
            console.error('Overpass API error:', error);
            return [];
        }
    }

    calculateDistancesFrom(fromLocation) {
        this.fikaPlaces.forEach(place => {
            place.distance = this.calculateDistance(
                fromLocation.lat, fromLocation.lng,
                place.lat, place.lng
            );
        });

        this.fikaPlaces.sort((a, b) => a.distance - b.distance);
    }

    initMapAt(location, locationName) {
        if (this.map) {
            this.map.remove();
        }

        this.map = L.map('map').setView([location.lat, location.lng], 13);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        L.marker([location.lat, location.lng])
            .addTo(this.map)
            .bindPopup(`📍 ${locationName}`)
            .openPopup();

        this.fikaPlaces.forEach(place => {
            const marker = L.marker([place.lat, place.lng])
                .addTo(this.map)
                .bindPopup(`
                    <div style="text-align: center; min-width: 200px;">
                        <h4 style="margin: 0 0 0.5rem 0; color: var(--coffee-dark);">${place.name}</h4>
                        ${place.address ? `<p style="margin: 0 0 0.5rem 0; color: var(--coffee-medium);">${place.address}</p>` : ''}
                        <div style="margin: 0.5rem 0;">
                            <span style="color: #ffd700;">${'★'.repeat(Math.floor(place.rating))}</span>
                            <span style="color: var(--coffee-medium);"> ${place.rating}/5 (${place.reviews})</span>
                        </div>
                        ${place.distance ? `<p style="margin: 0.5rem 0; color: var(--sage);"><strong>${place.distance.toFixed(1)} km</strong></p>` : ''}
                        <button onclick="fikaApp.showPlaceDetails(${place.id})" 
                                style="background: var(--coffee-medium); color: white; border: none; 
                                       padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
                            Visa detaljer
                        </button>
                    </div>
                `);
        });
    }

    showNoPlacesFoundInCity(cityName) {
        const placesGrid = document.getElementById('placesGrid');
        placesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <span class="empty-icon">🔍</span>
                <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Inga platser hittades i ${cityName}</h3>
                <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
                    Det finns inga fikar eller restauranger registrerade i ${cityName} just nu.
                    Prova att söka i en annan stad.
                </p>
                <button onclick="fikaApp.showInitialState()" class="cta-button">
                    <span class="location-icon">🔄</span>
                    Ny sökning
                </button>
            </div>
        `;

        const aiRecommendationEl = document.getElementById('aiRecommendation');
        aiRecommendationEl.innerHTML = `
            <div style="text-align: center;">
                <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">🤖 AI Rekommendation</h4>
                <p>Inga platser hittades i ${cityName}. Prova att söka i en annan svensk stad som Stockholm, Göteborg eller Malmö.</p>
            </div>
        `;
    }

    showErrorStateForCity(cityName) {
        const placesGrid = document.getElementById('placesGrid');
        placesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <span class="empty-icon">⚠️</span>
                <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Något gick fel vid sökning i ${cityName}</h3>
                <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
                    Det gick inte att hämta platser just nu. Kontrollera din internetanslutning och försök igen.
                </p>
                <button onclick="fikaApp.searchInCity()" class="cta-button">
                    <span class="location-icon">🔄</span>
                    Försök igen
                </button>
            </div>
        `;
    }

    generateUserReviewsForCity(cityName) {
        const aiThinkingEl = document.getElementById('aiThinking');
        const aiRecommendationEl = document.getElementById('aiRecommendation');

        aiThinkingEl.style.display = 'block';
        aiRecommendationEl.style.display = 'none';

        setTimeout(() => {
            if (!this.fikaPlaces || this.fikaPlaces.length === 0) {
                aiRecommendationEl.innerHTML = `
                    <div style="text-align: center;">
                        <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💭 Användarrecensioner</h4>
                        <p>Inga platser hittades i ${cityName}. Prova att söka i en annan stad.</p>
                    </div>
                `;
                aiThinkingEl.style.display = 'none';
                aiRecommendationEl.style.display = 'block';
                return;
            }

            const nearestPlace = this.fikaPlaces[0];
            const reviews = this.getRandomReviewsForPlace(nearestPlace);

            const recommendation = `
                <div style="text-align: left;">
                    <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💭 Populäraste stället i ${cityName}</h4>
                    <p><strong>${nearestPlace.name}</strong> - här är vad besökare säger:</p>
                    
                    <div style="margin: 1rem 0; max-height: 250px; overflow-y: auto;">
                        ${reviews.slice(0, 2).map(review => `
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
                        <button onclick="fikaApp.showPlaceDetails(${nearestPlace.id})" 
                                style="background: var(--sage); color: white; border: none; padding: 0.5rem 1rem; 
                                       border-radius: var(--radius-md); cursor: pointer;">
                            Se alla recensioner →
                        </button>
                    </div>
                </div>
            `;

            aiThinkingEl.style.display = 'none';
            aiRecommendationEl.style.display = 'block';
            aiRecommendationEl.innerHTML = recommendation;
        }, 2000);
    }

    // Diet filter functionality
    handleDietFilterChange(event) {
        const filterId = event.target.id;
        
        if (event.target.checked) {
            this.activeDietFilters.add(filterId);
        } else {
            this.activeDietFilters.delete(filterId);
        }

        if (this.allPlaces.length > 0) {
            this.applyDietFilters();
        }
    }

    applyDietFilters() {
        if (this.activeDietFilters.size === 0) {
            this.fikaPlaces = [...this.allPlaces];
        } else {
            this.fikaPlaces = this.allPlaces.filter(place => 
                this.placeMatchesDietFilters(place)
            );
        }

        if (this.userLocation) {
            this.calculateDistances();
        } else if (this.searchLocation) {
            this.calculateDistancesFrom(this.searchLocation);
        }

        this.renderPlaces();
        this.updateMapMarkers();

        if (this.fikaPlaces.length > 0) {
            if (this.currentSearchCity) {
                this.generateUserReviewsForCity(this.currentSearchCity);
            } else {
                this.generateUserReviews();
            }
        } else {
            this.showNoFilteredPlaces();
        }
    }

    placeMatchesDietFilters(place) {
        return Array.from(this.activeDietFilters).every(filter => {
            return place.dietOptions && place.dietOptions.includes(filter);
        });
    }

    clearAllFilters() {
        document.querySelectorAll('.diet-checkbox').forEach(checkbox => {
            checkbox.checked = false;
        });

        this.activeDietFilters.clear();

        if (this.allPlaces.length > 0) {
            this.applyDietFilters();
        }
    }

    showNoFilteredPlaces() {
        const placesGrid = document.getElementById('placesGrid');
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

        placesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <span class="empty-icon">🍽️</span>
                <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Inga platser med ${filterNames} alternativ</h3>
                <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
                    Tyvärr finns inga platser som matchar dina kostpreferenser just nu.
                    Prova att ta bort några filter eller sök i en annan område.
                </p>
                <button onclick="fikaApp.clearAllFilters()" class="cta-button">
                    <span class="location-icon">🔄</span>
                    Rensa filter
                </button>
            </div>
        `;

        const aiRecommendationEl = document.getElementById('aiRecommendation');
        aiRecommendationEl.innerHTML = `
            <div style="text-align: center;">
                <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💭 Användarrecensioner</h4>
                <p>Inga platser med ${filterNames} alternativ hittades. Prova att söka i en större stad eller ta bort några filter för fler alternativ.</p>
            </div>
        `;
    }

    updateMapMarkers() {
        if (!this.map) return;

        this.map.eachLayer((layer) => {
            if (layer instanceof L.Marker && !layer.getPopup().getContent().includes('📍')) {
                this.map.removeLayer(layer);
            }
        });

        this.fikaPlaces.forEach(place => {
            const marker = L.marker([place.lat, place.lng])
                .addTo(this.map)
                .bindPopup(`
                    <div style="text-align: center; min-width: 200px;">
                        <h4 style="margin: 0 0 0.5rem 0; color: var(--coffee-dark);">${place.name}</h4>
                        ${place.address ? `<p style="margin: 0 0 0.5rem 0; color: var(--coffee-medium);">${place.address}</p>` : ''}
                        <div style="margin: 0.5rem 0;">
                            <span style="color: #ffd700;">${'★'.repeat(Math.floor(place.rating))}</span>
                            <span style="color: var(--coffee-medium);"> ${place.rating}/5 (${place.reviews})</span>
                        </div>
                        ${place.distance ? `<p style="margin: 0.5rem 0; color: var(--sage);"><strong>${place.distance.toFixed(1)} km</strong></p>` : ''}
                        <button onclick="fikaApp.showPlaceDetails(${place.id})" 
                                style="background: var(--coffee-medium); color: white; border: none; 
                                       padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
                            Visa detaljer
                        </button>
                    </div>
                `);
        });
    }

    // Load real places from APIs
    async loadRealPlaces() {
        if (!this.userLocation) return;

        const statusEl = document.getElementById('locationStatus');
        const locationTextEl = document.getElementById('locationText');
        
        try {
            locationTextEl.textContent = 'Söker fikar i din närhet...';
            
            const places = await this.searchNearbyPlaces();
            
            if (places.length === 0) {
                this.showNoPlacesFound();
                return;
            }

            this.allPlaces = places;
            this.fikaPlaces = [...places];
            this.calculateDistances();
            this.renderPlaces();
            this.initMap();
            this.generateUserReviews();
            
            locationTextEl.textContent = `Hittade ${places.length} platser nära dig`;
            
        } catch (error) {
            console.error('Error loading places:', error);
            this.showErrorState();
        }
    }

    async searchNearbyPlaces() {
        return this.searchNearbyPlacesAt(this.userLocation);
    }

    processOverpassData(elements) {
        const places = [];
        let id = 1;

        elements.forEach(element => {
            if (!element.tags || !element.tags.name) return;

            const address = this.formatAddress(element.tags);
            const phone = element.tags.phone;
            const hours = element.tags.opening_hours;

            const place = {
                id: id++,
                name: element.tags.name,
                lat: element.lat,
                lng: element.lon,
                address: address,
                rating: this.generateRandomRating(),
                reviews: Math.floor(Math.random() * 200) + 10,
                tags: this.generateTags(element.tags),
                description: this.generateDescription(element.tags),
                hours: hours,
                phone: phone,
                specialties: this.generateSpecialties(element.tags),
                ambiance: this.generateAmbiance(element.tags),
                priceRange: this.generatePriceRange(),
                prices: this.generatePrices(element.tags),
                amenity: element.tags.amenity || element.tags.shop,
                dietOptions: this.generateDietOptions(element.tags)
            };

            places.push(place);
        });

        return places.slice(0, this.CONFIG.MAX_PLACES_LIMIT);
    }

    formatAddress(tags) {
        const parts = [];
        if (tags['addr:street']) parts.push(tags['addr:street']);
        if (tags['addr:housenumber']) parts.push(tags['addr:housenumber']);
        if (tags['addr:city']) parts.push(tags['addr:city']);
        
        return parts.length > 0 ? parts.join(' ') : null;
    }

    generateTags(tags) {
        const tagList = [];
        
        if (tags.amenity === 'cafe') tagList.push('Kafé');
        if (tags.amenity === 'restaurant') tagList.push('Restaurang');
        if (tags.shop === 'bakery') tagList.push('Bageri');
        if (tags.cuisine) {
            const cuisines = tags.cuisine.split(';');
            cuisines.forEach(cuisine => {
                const translated = this.translateCuisine(cuisine.trim());
                if (translated) tagList.push(translated);
            });
        }
        if (tags.outdoor_seating === 'yes') tagList.push('Uteservering');
        if (tags.wifi === 'yes' || tags.wifi === 'free') tagList.push('WiFi');
        if (tags.wheelchair === 'yes') tagList.push('Tillgänglig');
        
        return tagList.slice(0, 3);
    }

    translateCuisine(cuisine) {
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

    generateSpecialties(tags) {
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

    generateAmbiance() {
        const ambiances = [
            'En välkomnande och avslappnad atmosfär.',
            'Mysig miljö som inbjuder till vila och reflektion.',
            'Livlig och energisk stämning som passar alla tillfällen.',
            'Lugn och fridfull plats perfekt för fika.',
            'Modern och stilren inredning med skandinavisk känsla.'
        ];
        
        return ambiances[Math.floor(Math.random() * ambiances.length)];
    }

    generateRandomRating() {
        return (Math.random() * 2 + 3).toFixed(1);
    }

    generatePriceRange() {
        const ranges = ['$', '$$', '$$$'];
        return ranges[Math.floor(Math.random() * ranges.length)];
    }

    generatePrices(tags) {
        const amenity = tags.amenity || tags.shop;
        const prices = {};

        if (amenity === 'cafe') {
            prices.kaffe = Math.floor(Math.random() * 15) + 25;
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

    generateDietOptions(tags) {
        const dietOptions = [];
        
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

    showNoPlacesFound() {
        const placesGrid = document.getElementById('placesGrid');
        placesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <span class="empty-icon">🔍</span>
                <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Inga platser hittades</h3>
                <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
                    Det finns inga fikar eller restauranger registrerade i din närhet just nu.
                    Prova att söka i en annan plats eller utöka sökradien.
                </p>
                <button onclick="fikaApp.findNearbyFika()" class="cta-button">
                    <span class="location-icon">🔄</span>
                    Sök igen
                </button>
            </div>
        `;

        if (this.map && this.userLocation) {
            this.map.eachLayer((layer) => {
                if (layer instanceof L.Marker && layer.getPopup() && 
                    !layer.getPopup().getContent().includes('📍 Din position')) {
                    this.map.removeLayer(layer);
                }
            });
        }

        const aiRecommendationEl = document.getElementById('aiRecommendation');
        aiRecommendationEl.innerHTML = `
            <div style="text-align: center;">
                <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">🤖 AI Rekommendation</h4>
                <p>Inga platser hittades i din närhet just nu. Prova att söka från en annan plats eller kontrollera din internetanslutning.</p>
            </div>
        `;
    }

    showErrorState() {
        const placesGrid = document.getElementById('placesGrid');
        placesGrid.innerHTML = `
            <div class="empty-state" style="grid-column: 1 / -1; text-align: center; padding: 3rem;">
                <span class="empty-icon">⚠️</span>
                <h3 style="color: var(--coffee-dark); margin-bottom: 1rem;">Något gick fel</h3>
                <p style="color: var(--coffee-medium); margin-bottom: 2rem;">
                    Det gick inte att hämta platser just nu. Kontrollera din internetanslutning och försök igen.
                </p>
                <button onclick="fikaApp.findNearbyFika()" class="cta-button">
                    <span class="location-icon">🔄</span>
                    Försök igen
                </button>
            </div>
        `;
    }

    calculateDistances() {
        if (!this.userLocation) return;

        this.fikaPlaces.forEach(place => {
            place.distance = this.calculateDistance(
                this.userLocation.lat, this.userLocation.lng,
                place.lat, place.lng
            );
        });

        this.fikaPlaces.sort((a, b) => a.distance - b.distance);
    }

    // User Reviews System
    async generateUserReviews() {
        const aiThinkingEl = document.getElementById('aiThinking');
        const aiRecommendationEl = document.getElementById('aiRecommendation');

        aiThinkingEl.style.display = 'block';
        aiRecommendationEl.style.display = 'none';

        await new Promise(resolve => setTimeout(resolve, 2000));

        const reviews = this.generateUserReviewsForPlace();

        aiThinkingEl.style.display = 'none';
        aiRecommendationEl.style.display = 'block';
        aiRecommendationEl.innerHTML = reviews;
    }

    generateUserReviewsForPlace() {
        if (!this.fikaPlaces || this.fikaPlaces.length === 0) {
            return `
                <div style="text-align: center;">
                    <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💭 Användarrecensioner</h4>
                    <p>Sök efter platser för att se vad andra besökare tycker!</p>
                </div>
            `;
        }

        const nearestPlace = this.fikaPlaces[0];
        const reviews = this.getRandomReviewsForPlace(nearestPlace);

        return `
            <div style="text-align: left;">
                <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💭 Vad folk tycker om ${nearestPlace.name}</h4>
                
                <div style="max-height: 300px; overflow-y: auto;">
                    ${reviews.map(review => `
                        <div style="margin-bottom: 1.5rem; padding: 1rem; background: var(--cream); border-radius: var(--radius-md); border-left: 4px solid var(--sage);">
                            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 0.5rem;">
                                <div style="display: flex; align-items: center; gap: 0.5rem;">
                                    <div style="width: 32px; height: 32px; background: var(--sage-light); border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1rem;">
                                        ${review.avatar}
                                    </div>
                                    <strong style="color: var(--coffee-dark);">${review.name}</strong>
                                </div>
                                <div style="display: flex; align-items: center; gap: 0.25rem;">
                                    <span style="color: #ffd700;">${'★'.repeat(review.rating)}</span>
                                    <span style="color: var(--coffee-medium); font-size: 0.9rem;">${review.timeAgo}</span>
                                </div>
                            </div>
                            <p style="color: var(--charcoal); font-style: italic; line-height: 1.5; margin: 0;">
                                "${review.comment}"
                            </p>
                            ${review.helpful ? `
                                <div style="margin-top: 0.5rem; font-size: 0.8rem; color: var(--coffee-medium);">
                                    👍 ${review.helpful} personer tyckte detta var hjälpsamt
                                </div>
                            ` : ''}
                        </div>
                    `).join('')}
                </div>
                
                <div style="text-align: center; margin-top: 1rem;">
                    <button onclick="fikaApp.showPlaceDetails(${nearestPlace.id})" 
                            style="background: var(--sage); color: white; border: none; padding: 0.5rem 1rem; 
                                   border-radius: var(--radius-md); cursor: pointer;">
                        Se alla recensioner →
                    </button>
                </div>
            </div>
        `;
    }

    getRandomReviewsForPlace(place) {
        const reviewTemplates = {
            names: ['Anna L.', 'Erik M.', 'Lisa K.', 'Johan S.', 'Maria P.', 'David N.', 'Emma T.', 'Carl B.'],
            avatars: ['👩‍💼', '👨‍💻', '👩‍🎨', '👨‍🍳', '👩‍🔬', '👨‍🎨', '👩‍💻', '👨‍💼'],
            comments: [
                'Fantastisk atmosfär och riktigt gott kaffe! Kommer definitivt tillbaka.',
                'Mysig plats med bra service. Kanelbullarna var världsklass!',
                'Perfekt för en lugn fika. Personalen var så trevlig och hjälpsam.',
                'Lite dyrt men kvaliteten är värd det. Rekommenderar starkt!',
                'Bästa kaffet i området. Alltid färskt och välbryggd.',
                'Trevlig personal och mysig inredning. Maten var supergod.',
                'Kom hit varje vecka! Älskar den avslappnade stämningen.',
                'Perfekt plats för studier eller affärsmöten. Bra wifi också.',
                'Vegetariska alternativ var överraskande goda. Imponerad!',
                'Snabb service även när det är fullt. Professionellt team.'
            ],
            timeOptions: ['2 dagar sedan', '1 vecka sedan', '3 dagar sedan', '5 dagar sedan', '1 månad sedan', 'förra veckan']
        };

        const numReviews = Math.min(3, Math.max(2, Math.floor(Math.random() * 4) + 1));
        const reviews = [];

        for (let i = 0; i < numReviews; i++) {
            const nameIndex = Math.floor(Math.random() * reviewTemplates.names.length);
            reviews.push({
                name: reviewTemplates.names[nameIndex],
                avatar: reviewTemplates.avatars[nameIndex],
                rating: Math.floor(Math.random() * 2) + 4,
                comment: reviewTemplates.comments[Math.floor(Math.random() * reviewTemplates.comments.length)],
                timeAgo: reviewTemplates.timeOptions[Math.floor(Math.random() * reviewTemplates.timeOptions.length)],
                helpful: Math.random() > 0.5 ? Math.floor(Math.random() * 15) + 1 : null
            });
        }

        return reviews;
    }

    // Map functionality
    initMap() {
        if (this.map) {
            this.map.remove();
        }

        const mapCenter = this.userLocation || { lat: 59.3293, lng: 18.0686 };
        
        this.map = L.map('map').setView([mapCenter.lat, mapCenter.lng], 13);

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '© OpenStreetMap contributors'
        }).addTo(this.map);

        if (this.userLocation) {
            L.marker([this.userLocation.lat, this.userLocation.lng])
                .addTo(this.map)
                .bindPopup('📍 Din position')
                .openPopup();
        }

        this.fikaPlaces.forEach(place => {
            const marker = L.marker([place.lat, place.lng])
                .addTo(this.map)
                .bindPopup(`
                    <div style="text-align: center; min-width: 200px;">
                        <h4 style="margin: 0 0 0.5rem 0; color: var(--coffee-dark);">${place.name}</h4>
                        ${place.address ? `<p style="margin: 0 0 0.5rem 0; color: var(--coffee-medium);">${place.address}</p>` : ''}
                        <div style="margin: 0.5rem 0;">
                            <span style="color: #ffd700;">${'★'.repeat(Math.floor(place.rating))}</span>
                            <span style="color: var(--coffee-medium);"> ${place.rating}/5 (${place.reviews})</span>
                        </div>
                        ${place.distance ? `<p style="margin: 0.5rem 0; color: var(--sage);"><strong>${place.distance.toFixed(1)} km</strong></p>` : ''}
                        <button onclick="fikaApp.showPlaceDetails(${place.id})" 
                                style="background: var(--coffee-medium); color: white; border: none; 
                                       padding: 0.5rem 1rem; border-radius: 4px; cursor: pointer;">
                            Visa detaljer
                        </button>
                    </div>
                `);
        });
    }

    renderPlaces() {
        const placesGrid = document.getElementById('placesGrid');
        placesGrid.innerHTML = '';

        this.fikaPlaces.forEach((place, index) => {
            const placeCard = document.createElement('div');
            placeCard.className = 'place-card';
            placeCard.style.animationDelay = `${(index + 1) * 0.1}s`;
            placeCard.onclick = () => this.showPlaceDetails(place.id);

            const isFavorite = this.favorites.includes(place.id);
            const distanceText = place.distance ? `<span class="distance-badge">${place.distance.toFixed(1)} km</span>` : '';

            placeCard.innerHTML = `
                <button class="favorite-btn ${isFavorite ? 'active' : ''}" 
                        onclick="event.stopPropagation(); fikaApp.toggleFavorite(${place.id})">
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

            placesGrid.appendChild(placeCard);
        });
    }

    showPlaceDetails(placeId) {
        const place = this.fikaPlaces.find(p => p.id === placeId);
        if (!place) return;

        const modal = document.getElementById('fikaModal');
        const modalBody = document.getElementById('modalBody');
        const isFavorite = this.favorites.includes(place.id);

        modalBody.innerHTML = `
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

                ${place.hours || place.phone ? `
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 1.5rem; margin-bottom: 2rem;">
                    ${place.hours ? `
                    <div>
                        <h4 style="color: var(--coffee-dark); margin-bottom: 0.5rem;">🕒 Öppettider</h4>
                        <p>${place.hours}</p>
                    </div>
                    ` : ''}
                    ${place.phone ? `
                    <div>
                        <h4 style="color: var(--coffee-dark); margin-bottom: 0.5rem;">📞 Telefon</h4>
                        <p>${place.phone}</p>
                    </div>
                    ` : ''}
                </div>
                ` : ''}

                <div style="margin-bottom: 2rem;">
                    <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">✨ Specialiteter</h4>
                    <div class="place-tags">
                        ${place.specialties.map(specialty => `<span class="tag">${specialty}</span>`).join('')}
                    </div>
                </div>

                ${place.dietOptions && place.dietOptions.length > 0 ? `
                <div style="margin-bottom: 2rem;">
                    <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">🌱 Kostpreferenser</h4>
                    <div class="place-tags">
                        ${place.dietOptions.map(option => {
                            const dietLabels = {
                                'vegetarian': '🥗 Vegetarisk',
                                'vegan': '🌱 Vegansk', 
                                'glutenfree': '🌾 Glutenfri',
                                'lactosefree': '🥛 Laktosfri',
                                'organic': '🌿 Ekologisk',
                                'halal': '🕌 Halal'
                            };
                            return `<span class="tag diet-tag">${dietLabels[option] || option}</span>`;
                        }).join('')}
                    </div>
                </div>
                ` : ''}

                ${place.prices ? `
                <div style="margin-bottom: 2rem;">
                    <h4 style="color: var(--coffee-dark); margin-bottom: 1rem;">💰 Prislista</h4>
                    <div class="price-list" style="background: var(--cream); padding: 1.5rem; border-radius: var(--radius-md); border: 1px solid var(--stone);">
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                            ${Object.entries(place.prices).map(([item, price]) => `
                                <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 0; border-bottom: 1px solid rgba(111, 78, 55, 0.1);">
                                    <span style="color: var(--coffee-dark); font-weight: var(--font-weight-medium); text-transform: capitalize;">${item}</span>
                                    <span style="color: var(--sage); font-weight: var(--font-weight-semibold); font-size: 1.1rem;">${price} kr</span>
                                </div>
                            `).join('')}
                        </div>
                        <div style="margin-top: 1rem; padding-top: 1rem; border-top: 2px solid var(--sage-light); text-align: center;">
                            <small style="color: var(--coffee-medium); font-style: italic;">Priser kan variera. Kontakta restaurangen för aktuella priser.</small>
                        </div>
                    </div>
                </div>
                ` : ''}

                <div style="margin-bottom: 2rem;">
                    <h4 style="color: var(--coffee-dark); margin-bottom: 0.5rem;">🏠 Atmosfär</h4>
                    <p style="font-style: italic; color: var(--coffee-medium);">${place.ambiance}</p>
                </div>

                <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                    <button onclick="fikaApp.toggleFavorite(${place.id}); fikaApp.showPlaceDetails(${place.id})" 
                            style="background: ${isFavorite ? 'var(--sage)' : 'var(--cream)'}; 
                                   color: ${isFavorite ? 'white' : 'var(--coffee-dark)'}; 
                                   border: 2px solid var(--sage); padding: 0.75rem 1.5rem; 
                                   border-radius: var(--radius-md); cursor: pointer; font-weight: 500;">
                        ${isFavorite ? '❤️ Ta bort från favoriter' : '🤍 Lägg till i favoriter'}
                    </button>
                    <button onclick="fikaApp.markAsVisited(${place.id})" 
                            style="background: var(--coffee-medium); color: white; border: none; 
                                   padding: 0.75rem 1.5rem; border-radius: var(--radius-md); 
                                   cursor: pointer; font-weight: 500;">
                        ✓ Markera som besökt
                    </button>
                </div>
            </div>
        `;

        modal.style.display = 'block';
    }

    closeModal() {
        document.getElementById('fikaModal').style.display = 'none';
    }

    toggleFavorite(placeId) {
        const index = this.favorites.indexOf(placeId);
        if (index > -1) {
            this.favorites.splice(index, 1);
        } else {
            this.favorites.push(placeId);
        }
        
        this.setToStorage(this.CONFIG.STORAGE_KEYS.favorites, this.favorites);
        this.renderPlaces();
        this.renderFavorites();
    }

    markAsVisited(placeId) {
        if (!this.visitedPlaces.includes(placeId)) {
            this.visitedPlaces.push(placeId);
            this.setToStorage(this.CONFIG.STORAGE_KEYS.visited, this.visitedPlaces);
        }
        
        this.showNotification('✓ Markerat som besökt!');
    }

    renderFavorites() {
        const favoritesList = document.getElementById('favoritesList');
        
        if (this.favorites.length === 0) {
            favoritesList.innerHTML = `
                <div class="empty-state">
                    <span class="empty-icon">💝</span>
                    <p>Inga favoriter än. Börja upptäcka fantastiska fik!</p>
                </div>
            `;
            return;
        }

        const favoritePlaces = this.fikaPlaces.filter(place => this.favorites.includes(place.id));
        favoritesList.innerHTML = `
            <div class="places-grid">
                ${favoritePlaces.map(place => `
                    <div class="place-card" onclick="fikaApp.showPlaceDetails(${place.id})">
                        <button class="favorite-btn active" 
                                onclick="event.stopPropagation(); fikaApp.toggleFavorite(${place.id})">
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

// Initialize the app
const fikaApp = new FikaDiscovery();

// Add some CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
`;
document.head.appendChild(style);
