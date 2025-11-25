export const FLIGHT_CONFIG = {
    MAX_ALTITUDE_METERS: 12000,
    MIN_ALTITUDE_METERS: 1000,
    SEARCH_RADIUS_KM: 150,
    UPDATE_INTERVAL_MS: 10000,
    VISIBLE_ANGLE_DEGREES: 45,
  } as const;
  
  export const OPENSKY_API = {
    BASE_URL: 'https://opensky-network.org/api',
    STATES_ENDPOINT: '/states/all',
  } as const;
  