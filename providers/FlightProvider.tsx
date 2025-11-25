import createContextHook from '@nkzw/create-context-hook';
import { useState, useEffect } from 'react';
import { Platform } from 'react-native';
import * as Location from 'expo-location';
import { useQuery } from '@tanstack/react-query';
import { FlightData, UserLocation, OpenSkyResponse } from '@/types/flight';
import { OPENSKY_API, FLIGHT_CONFIG } from '@/constants/config';
import { parseOpenSkyState, convertToFlightData } from '@/utils/flight';

export const [FlightProvider, useFlights] = createContextHook(() => {
  const [location, setLocation] = useState<UserLocation | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);

  const flightsQuery = useQuery({
    queryKey: ['flights', location],
    queryFn: async () => {
      if (!location) return [];

      const { latitude, longitude } = location;
      const latMin = latitude - 1.5;
      const latMax = latitude + 1.5;
      const lonMin = longitude - 2;
      const lonMax = longitude + 2;

      const url = `${OPENSKY_API.BASE_URL}${OPENSKY_API.STATES_ENDPOINT}?lamin=${latMin}&lomin=${lonMin}&lamax=${latMax}&lomax=${lonMax}`;

      console.log('Fetching flights from OpenSky Network...');
      const response = await fetch(url);
      
      if (!response.ok) {
        throw new Error(`OpenSky API error: ${response.status}`);
      }

      const data: OpenSkyResponse = await response.json();
      
      if (!data.states) {
        console.log('No flights found in area');
        return [];
      }

      console.log(`Found ${data.states.length} flights`);

      const flights: FlightData[] = data.states
        .map((state) => {
          const parsed = parseOpenSkyState(state);
          return convertToFlightData(
            parsed,
            location.latitude,
            location.longitude,
            location.altitude || 0
          );
        })
        .filter((flight): flight is FlightData => flight !== null && !flight.onGround)
        .sort((a, b) => (a.distance || 0) - (b.distance || 0));

      console.log(`Processed ${flights.length} active flights`);
      return flights;
    },
    enabled: !!location,
    refetchInterval: FLIGHT_CONFIG.UPDATE_INTERVAL_MS,
    staleTime: FLIGHT_CONFIG.UPDATE_INTERVAL_MS / 2,
  });

  useEffect(() => {
    let subscription: Location.LocationSubscription | null = null;

    (async () => {
      try {
        console.log('Requesting location permissions...');
        const { status } = await Location.requestForegroundPermissionsAsync();
        
        if (status !== 'granted') {
          setLocationError('Location permission denied');
          console.log('Location permission denied');
          return;
        }

        console.log('Location permission granted');

        if (Platform.OS === 'web') {
          const loc = await Location.getCurrentPositionAsync({
            accuracy: Location.Accuracy.Balanced,
          });
          
          setLocation({
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
            altitude: loc.coords.altitude,
            accuracy: loc.coords.accuracy,
            heading: loc.coords.heading,
          });

          const updateInterval = setInterval(async () => {
            try {
              const updatedLoc = await Location.getCurrentPositionAsync({
                accuracy: Location.Accuracy.Balanced,
              });
              setLocation({
                latitude: updatedLoc.coords.latitude,
                longitude: updatedLoc.coords.longitude,
                altitude: updatedLoc.coords.altitude,
                accuracy: updatedLoc.coords.accuracy,
                heading: updatedLoc.coords.heading,
              });
            } catch (error) {
              console.error('Error updating location:', error);
            }
          }, 5000);

          return () => clearInterval(updateInterval);
        } else {
          subscription = await Location.watchPositionAsync(
            {
              accuracy: Location.Accuracy.Balanced,
              timeInterval: 5000,
              distanceInterval: 10,
            },
            (loc) => {
              setLocation({
                latitude: loc.coords.latitude,
                longitude: loc.coords.longitude,
                altitude: loc.coords.altitude,
                accuracy: loc.coords.accuracy,
                heading: loc.coords.heading,
              });
              console.log('Location updated:', loc.coords.latitude, loc.coords.longitude);
            }
          );
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to get location';
        setLocationError(message);
        console.error('Location error:', error);
      }
    })();

    return () => {
      if (subscription) {
        subscription.remove();
      }
    };
  }, []);

  return {
    location,
    locationError,
    flights: flightsQuery.data || [],
    isLoadingFlights: flightsQuery.isLoading,
    isRefetchingFlights: flightsQuery.isRefetching,
    flightsError: flightsQuery.error,
    refetchFlights: flightsQuery.refetch,
  };
});

export function useVisibleFlights() {
  const { flights } = useFlights();
  return flights.filter((flight) => flight.isVisible);
}
