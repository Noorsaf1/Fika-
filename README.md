# 🇸🇪 Fika Discovery Platform

En modern, responsiv webbapplikation för att upptäcka svenska fikaställen med premium skandinavisk design.

## ✨ Funktioner

- **🗺️ Realtidsökning** - Hitta fikar baserat på din position eller sök i specifika städer
- **🔍 Avancerad filtrering** - Filtrera efter kostpreferenser (vegetarisk, vegansk, glutenfri, etc.)
- **💝 Favoriter & Profil** - Spara dina favoritställen och håll koll på besökta platser  
- **📱 Responsiv Design** - Perfekt anpassad för mobil, tablet och desktop
- **🎨 Premium UI/UX** - Glasmorphism, smooth animationer och skandinavisk estetik
- **🤖 AI-recensioner** - Simulerade användarrecensioner och rekommendationer

## 🏗️ Arkitektur

Projektet följer en modern, modulär arkitektur med separerade concerns:

```
├── css/                    # Stylesheets
│   ├── components/         # Komponentspecifika styles
│   ├── layout/            # Layout-komponenter  
│   ├── utilities/         # Utilities och helpers
│   ├── variables.css      # CSS custom properties
│   ├── base.css          # Base styles och reset
│   └── main.css          # Huvudsaklig CSS-fil
├── js/                    # JavaScript modules
│   ├── components/        # UI-komponenter
│   ├── services/         # Business logic services
│   ├── utils/            # Utility functions
│   ├── config/           # Konfiguration
│   └── app.js           # Huvudapplikation
├── assets/               # Statiska tillgångar
│   ├── images/          # Bilder
│   ├── icons/           # Ikoner
│   └── favicon.ico      # Favicon
└── index.html           # Huvudsaklig HTML-fil
```

## 🛠️ Teknisk Stack

- **Frontend**: Vanilla JavaScript (ES6+ modules)
- **Styling**: CSS3 med custom properties, glasmorphism, CSS Grid/Flexbox
- **Kartor**: Leaflet.js
- **Data**: OpenStreetMap Overpass API, Nominatim Geocoding
- **Build**: Inga build-verktyg - ren modern JavaScript

## 🚀 Installation & Setup

1. **Klona projektet**
   ```bash
   git clone [repository-url]
   cd fika-discovery
   ```

2. **Starta en lokal server**
   ```bash
   # Med Python 3
   python -m http.server 8000
   
   # Med Node.js (http-server)
   npx http-server
   
   # Med PHP
   php -S localhost:8000
   ```

3. **Öppna i webbläsare**
   ```
   http://localhost:8000
   ```

## 📋 API:er som används

- **Overpass API** - För att hämta fikar/restauranger från OpenStreetMap
- **Nominatim API** - För geokodning av städer och adresser
- **Geolocation API** - För användarens position

## 🎨 Design System

### Färgpalett
- **Coffee tones**: `#2a1810`, `#6f4e37`, `#a67c5a`
- **Sage greens**: `#8fa478`, `#a8c196`  
- **Warm neutrals**: `#fefcf9`, `#f7f3ee`, `#e5e1dc`
- **Accent gold**: `#d4af37`

### Typografi
- **Font**: Inter (300, 400, 500, 600, 700)
- **Hierarchy**: Responsive clamp() funktioner
- **Spacing**: Consistent spacing system

### Animationer
- **Easing**: Custom cubic-bezier curves
- **Performance**: Hardware-accelerated transforms
- **Accessibility**: Respekterar `prefers-reduced-motion`

## 📱 Browser Support

- **Modern browsers**: Chrome 90+, Firefox 88+, Safari 14+, Edge 90+
- **ES6 Modules**: Krävs för JavaScript
- **CSS Grid & Flexbox**: För layout
- **Backdrop-filter**: För glasmorphism-effekter

## 🔧 Utveckling

### Kodstandard
- **ES6+ Modules** - Import/export syntax
- **Classes** - Objektorienterad struktur
- **Async/Await** - För asynkron kod
- **Destructuring** - För clean kod

### Filstruktur
Varje modul har sitt eget ansvarsområde:
- **Services** - API-calls och business logic
- **Components** - UI-komponenter och interaktioner  
- **Utils** - Hjälpfunktioner och utilities
- **Config** - Konfigurationsinställningar

## 🚀 Deployment

Statisk webbsida som kan hostas på:
- **GitHub Pages**
- **Netlify** 
- **Vercel**
- **Firebase Hosting**
- Vilken statisk hosting som helst

## 📄 Licens

MIT License - Se LICENSE fil för detaljer.

## 🤝 Bidra

1. Fork projektet
2. Skapa en feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit dina ändringar (`git commit -m 'Add some AmazingFeature'`)  
4. Push till branchen (`git push origin feature/AmazingFeature`)
5. Öppna en Pull Request

## 📞 Support

För support eller frågor, öppna ett issue på GitHub.

---

**Byggt med ❤️ för svenska fikaälskare** ☕
