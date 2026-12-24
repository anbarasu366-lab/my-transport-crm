# My Transport CRM

A multi-tenant **Transport CRM** built for **Individual Owners (1+ vehicles)**, **Transport Companies**, and **SaaS Fleets** across **Web**, **Windows**, and **Android**.

## Business Models & Vehicle Tiers

| Plan | Business Model | Min Vehicles | Max Vehicles | Team Users | Branches |
| :--- | :--- | :---: | :---: | :---: | :---: |
| **Starter** | Individual Owner | 1 | 5 | 2 | 1 |
| **Growth** | Transport Company | 1 | 50 | 15 | 5 |
| **Enterprise** | SaaS Fleet | 1 | 500 | Unlimited | Unlimited |

## Quick Start (Web + API)

```bash
npm install
npm run build
npm start        # Serves API + built UI on http://localhost:4000
```

For hot-reload development:
```bash
npm run dev      # Runs Express API (:4000) + Vite (:5173)
```

### Demo Accounts (Password: `demo1234`)
- **Individual Owner (1 Vehicle):** `owner@singhtransport.in`
- **Transport Company (5 Vehicles):** `ops@bharatlogistics.in`
- **Enterprise SaaS Fleet:** `admin@fleetscale.io`

## Windows Desktop (Electron)

```bash
npm install -D electron electron-builder
npm run electron:start
# Build Windows NSIS installer & Portable .exe:
npx electron-builder --win
```

## Android Mobile (Capacitor)

The native Android project is generated in `android/`.
```bash
npm run cap:sync
# Open in Android Studio or build APK via Gradle:
cd android && ./gradlew assembleDebug
```

## Verification

```bash
npm run lint
npm run build
npm test
```
