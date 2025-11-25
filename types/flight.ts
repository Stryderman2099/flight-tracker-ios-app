export interface FlightState {
    icao24: string;
    callsign: string | null;
    origin_country: string;
    time_position: number | null;
    last_contact: number;
    longitude: number | null;
    latitude: number | null;
    baro_altitude: number | null;
    on_ground: boolean;
    velocity: number | null;
    true_track: number | null;
    vertical_rate: number | null;
    sensors: number[] | null;
    geo_altitude: number | null;
    squawk: string | null;
    spi: boolean;
    position_source: number;
  }
  
  export interface FlightData {
    icao24: string;
    callsign: string;
    latitude: number;
    longitude: number;
    altitude: number;
    velocity: number;
    heading: number;
    verticalRate: number;
    country: string;
    onGround: boolean;
    lastContact: number;
    distance?: number;
    bearing?: number;
    elevation?: number;
    isVisible?: boolean;
  }
  
  export interface UserLocation {
    latitude: number;
    longitude: number;
    altitude: number | null;
    accuracy: number | null;
    heading: number | null;
  }
  
  export interface OpenSkyResponse {
    time: number;
    states: (string | number | boolean | null)[][] | null;
  }
  