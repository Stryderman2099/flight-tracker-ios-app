# Flight Tracker

Flight Tracker is an Expo + React Native app that turns your phone into a portable radar. The app pulls live aircraft data from the OpenSky Network API, watches your current location, and highlights flights around you in three complementary views:

- **Flights tab** lists each aircraft with altitude, speed, heading, vertical trend, distance, and visibility flags.
- **Compass tab** uses device sensors to turn the phone into a heads-up compass that shows the direction and elevation of the closest visible aircraft.
- **Map tab** renders your position with native `react-native-maps`, draws every tracked plane, and badges the count of visible flights.

React Query keeps remote data fresh, Expo Location/Sensors feed telemetry, and lightweight utility helpers derive distance, bearing, and visibility calculations in real time.

## Project Structure

```
flight-tracker/
├── app/                    # App screens (Expo Router)
│   ├── tabs/              # Tab navigation screens
│   │   ├── _layout.tsx    # Tab layout configuration
│   │   ├── flights.tsx    # Flight list screen
│   │   ├── compass.tsx    # Compass view screen
│   │   └── map.tsx        # Map view screen
│   ├── _layout.tsx        # Root layout
│   ├── index.tsx          # Entry point (redirects to flights)
│   └── +not-found.tsx     # 404 screen
├── assets/                # Static assets
│   └── images/           # App icons and images
├── constants/             # App constants and configuration
│   ├── colors.ts          # Color theme
│   └── config.ts          # API configuration
├── providers/             # React context providers
│   └── FlightProvider.tsx # Flight data and location provider
├── types/                 # TypeScript type definitions
│   └── flight.ts          # Flight data types
├── utils/                 # Utility functions
│   └── flight.ts          # Flight data processing utilities
├── app.json              # Expo configuration
├── package.json          # Dependencies and scripts
└── tsconfig.json         # TypeScript configuration
```

## Stack

- Expo Router + React Native
- TypeScript + React Query
- Expo Location, Sensors, and react-native-maps

## Run locally

1. Install Node.js 18+, npm, and the Expo Go app (for on-device preview).
2. Install dependencies with `npm install`.
3. Start the dev server with `npm start` and scan the QR code from Expo Go or press the on-screen keys for iOS/Android/web.

