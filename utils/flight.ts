import { FlightState, FlightData } from '@/types/flight';
import { FLIGHT_CONFIG } from '@/constants/config';

export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export function calculateBearing(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  let bearing = toDeg(Math.atan2(y, x));
  return (bearing + 360) % 360;
}

export function calculateElevation(
  distance: number,
  altitude: number,
  viewerAltitude: number = 0
): number {
  const altitudeDiff = altitude - viewerAltitude;
  const distanceMeters = distance * 1000;
  const elevation = toDeg(Math.atan2(altitudeDiff, distanceMeters));
  return elevation;
}

export function isFlightVisible(
  distance: number,
  altitude: number,
  elevation: number
): boolean {
  if (distance > FLIGHT_CONFIG.SEARCH_RADIUS_KM) return false;
  if (altitude < FLIGHT_CONFIG.MIN_ALTITUDE_METERS) return false;
  if (altitude > FLIGHT_CONFIG.MAX_ALTITUDE_METERS) return false;
  if (elevation < 10) return false;
  return true;
}

export function parseOpenSkyState(state: (string | number | boolean | null)[]): FlightState {
  return {
    icao24: state[0] as string,
    callsign: state[1] as string | null,
    origin_country: state[2] as string,
    time_position: state[3] as number | null,
    last_contact: state[4] as number,
    longitude: state[5] as number | null,
    latitude: state[6] as number | null,
    baro_altitude: state[7] as number | null,
    on_ground: state[8] as boolean,
    velocity: state[9] as number | null,
    true_track: state[10] as number | null,
    vertical_rate: state[11] as number | null,
    sensors: state[12] as number[] | null,
    geo_altitude: state[13] as number | null,
    squawk: state[14] as string | null,
    spi: state[15] as boolean,
    position_source: state[16] as number,
  };
}

export function convertToFlightData(
  state: FlightState,
  userLat?: number,
  userLon?: number,
  userAlt?: number
): FlightData | null {
  if (
    state.latitude === null ||
    state.longitude === null ||
    state.geo_altitude === null ||
    state.velocity === null ||
    state.true_track === null ||
    state.vertical_rate === null
  ) {
    return null;
  }

  const flight: FlightData = {
    icao24: state.icao24,
    callsign: state.callsign?.trim() || state.icao24.toUpperCase(),
    latitude: state.latitude,
    longitude: state.longitude,
    altitude: state.geo_altitude,
    velocity: state.velocity,
    heading: state.true_track,
    verticalRate: state.vertical_rate,
    country: state.origin_country,
    onGround: state.on_ground,
    lastContact: state.last_contact,
  };

  if (userLat !== undefined && userLon !== undefined) {
    const distance = calculateDistance(
      userLat,
      userLon,
      flight.latitude,
      flight.longitude
    );
    const bearing = calculateBearing(
      userLat,
      userLon,
      flight.latitude,
      flight.longitude
    );
    const elevation = calculateElevation(distance, flight.altitude, userAlt || 0);
    const isVisible = isFlightVisible(distance, flight.altitude, elevation);

    flight.distance = distance;
    flight.bearing = bearing;
    flight.elevation = elevation;
    flight.isVisible = isVisible;
  }

  return flight;
}

export function formatAltitude(meters: number): string {
  const feet = Math.round(meters * 3.28084);
  return `${feet.toLocaleString()} ft`;
}

export function formatSpeed(metersPerSecond: number): string {
  const knots = Math.round(metersPerSecond * 1.94384);
  return `${knots} kts`;
}

export function formatDistance(km: number): string {
  if (km < 1) {
    return `${Math.round(km * 1000)} m`;
  }
  return `${km.toFixed(1)} km`;
}

export function getCardinalDirection(degrees: number): string {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}

function toRad(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function toDeg(radians: number): number {
  return (radians * 180) / Math.PI;
}
