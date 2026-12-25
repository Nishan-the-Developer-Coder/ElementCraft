# ElementCraft: Interactive Periodic Table & Virtual Chemistry Lab

**Live Demo:** [https://YOUR_USERNAME.github.io/elementcraft/](https://YOUR_USERNAME.github.io/elementcraft/) *(replace with your GitHub Pages URL)*

ElementCraft is a zero-lag, responsive web application for exploring all **118 chemical elements** and simulating **65+ real chemical reactions** in an interactive virtual chemistry lab. Styled with Material Design 3 Expressive (MD3E) tokens, dynamic light/dark mode, pure SVG/Canvas animations, and Firebase v10+ Auth & Cloud Firestore cross-device sync (with automatic Guest / Offline `localStorage` fallback), ElementCraft is engineered for instant static deployment on GitHub Pages.

---

## Core Features

- **Complete 118-Element Periodic Table (`H` 1 through `Og` 118)**
  - Classic 18-column CSS Grid on desktop; zero-horizontal-scroll responsive card matrix on tablets and mobile devices.
  - Real-time **Temperature Slider (0 K – 6000 K)** updating Solid / Liquid / Gas / Unknown states across all 118 elements using each element's real melting and boiling points.
  - High-contrast category color tokens, search by name/symbol/atomic number, and filters for category, phase, block (`s`, `p`, `d`, `f`), and favorites.
- **Rich Element Inspector & Animated Bohr Model**
  - Click any element to inspect atomic mass, electron configuration, Pauling electronegativity, atomic radius, 1st ionization energy, oxidation states, melting/boiling points, discovery year, discoverer, and real-world applications.
  - Interactive **2D SVG Bohr Model** with animated orbiting electrons per shell and Play/Pause control.
- **Virtual Chemistry Lab & Element Mixing Sandbox**
  - Drag-and-drop or click-to-add atoms of all 118 elements or common bench reagents (`H₂O`, `HCl`, `NaOH`, `H₂O₂`, `CaCO₃`, `CH₄`, `NH₃`, `H₂SO₄`, `CuSO₄`, `AgNO₃`) with `+/-` count steppers.
  - **Lab Equipment**: Bunsen Burner temperature slider (`298 K – 3000 K`), Catalyst toggle, Spark Igniter button, calibrated **pH Meter (0–14)**, State readout, and Balanced Chemical Equation display.
  - **65+ Realistic Reactions** with 60fps HTML5 2D Canvas particle effects (bubbling gas, exothermic glow, smoke, precipitate crystals, spark arcs, and a safe, skippable lab explosion shake for volatile combinations like Cesium + Water).
- **Pokedex-Style Compound Discovery Log**
  - Tracks every synthesized compound with revealable lab hints and one-click loading into the reaction flask.
- **Firebase Authentication & Cloud Firestore Sync**
  - Modular Firebase v10+ SDK loaded via official CDN imports.
  - One-click **Google Sign-In** syncing Discovered Compounds, Saved Custom Mixtures, Favorite Elements, and Theme/Lab Preferences in real time under `users/{uid}`.
  - Works out of the box in **Guest / Offline Mode** via `localStorage` before any Firebase keys are added.

---

## Local Setup Guide

### Prerequisites

- Node.js 20+ (or Bun)
- npm

### Installation & Development

```bash
git clone https://github.com/YOUR_USERNAME/elementcraft.git
cd elementcraft
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

### Production Static Build

```bash
npm run build
```

Vite outputs a relative-path static bundle (`base: './'`) into `dist/`, ready for GitHub Pages subpath hosting (`https://username.github.io/repo-name/`).

---

## Firebase Setup Instructions (Auth + Cloud Firestore)

ElementCraft works immediately in Guest / Offline Mode. Follow these steps to enable Google Sign-In and cross-device cloud sync:

### 1. Create a Firebase Project & Web App

1. Go to the [Firebase Console](https://console.firebase.google.com/) and create a new project.
2. Click the Web (`</>`) icon to register a Web App and copy the generated `firebaseConfig` object.
3. Open `firebase-config.js` in the repository root and paste your credentials:

```js
export const firebaseConfig = {
  apiKey: "AIzaSy...",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.firebasestorage.app",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

### 2. Enable Google Sign-In & Authorized Domains

1. In the Firebase Console, open **Build → Authentication → Sign-in method**.
2. Click **Add new provider → Google**, toggle **Enable**, set a support email, and click **Save**.
3. Go to **Authentication → Settings → Authorized domains** and click **Add domain**.
4. Add your GitHub Pages domain (e.g. `your-username.github.io`). `localhost` is already authorized for local testing.

### 3. Create Cloud Firestore & Apply Security Rules

1. Open **Build → Firestore Database → Create database** (choose Production mode and your preferred region).
2. Navigate to the **Rules** tab and publish the following per-user security rules so each user can only read and write their own document under `users/{uid}`:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

---

## Deploying to GitHub Pages

This repository includes `.github/workflows/deploy.yml` configured with official GitHub Actions (`actions/checkout@v4`, `actions/configure-pages@v5`, `actions/upload-pages-artifact@v3`, `actions/deploy-pages@v4`):

1. Push this repository to GitHub on the `main` branch.
2. In your GitHub repository, go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Every push to `main` automatically builds and publishes the latest static site to `https://<username>.github.io/<repo-name>/`.

---

## License

Released under the [MIT License](./LICENSE).
