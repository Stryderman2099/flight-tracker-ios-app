import { StyleSheet, View, Text, ActivityIndicator, Platform } from 'react-native';
import { Stack } from 'expo-router';
import MapView, { Marker, PROVIDER_DEFAULT, Region } from 'react-native-maps';
import { useFlights } from '@/providers/FlightProvider';
import Colors from '@/constants/colors';
import { MapPin, Plane } from 'lucide-react-native';
import { formatAltitude } from '@/utils/flight';
import { useMemo } from 'react';
import { FlightData } from '@/types/flight';

export default function MapScreen() {
  const { flights, location, isLoadingFlights } = useFlights();

  const mapRegion = useMemo<Region | null>(() => {
    if (!location || flights.length === 0) {
      return location
        ? {
            latitude: location.latitude,
            longitude: location.longitude,
            latitudeDelta: 0.1,
            longitudeDelta: 0.1,
          }
        : null;
    }

    const latitudes = [location.latitude, ...flights.map((f: FlightData) => f.latitude)];
    const longitudes = [location.longitude, ...flights.map((f: FlightData) => f.longitude)];

    const minLat = Math.min(...latitudes);
    const maxLat = Math.max(...latitudes);
    const minLon = Math.min(...longitudes);
    const maxLon = Math.max(...longitudes);

    const padding = 0.15;
    const latRange = maxLat - minLat || 0.01;
    const lonRange = maxLon - minLon || 0.01;

    return {
      latitude: (minLat + maxLat) / 2,
      longitude: (minLon + maxLon) / 2,
      latitudeDelta: latRange * (1 + padding * 2),
      longitudeDelta: lonRange * (1 + padding * 2),
    };
  }, [location, flights]);

  const visibleFlights = flights.filter((f: FlightData) => f.isVisible);

  if (!location) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Map' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.dark.primary} />
          <Text style={styles.loadingText}>Getting your location...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Map' }} />

      <MapView
        provider={Platform.OS === 'ios' ? PROVIDER_DEFAULT : undefined}
        style={styles.map}
        initialRegion={mapRegion || undefined}
        region={mapRegion || undefined}
        showsUserLocation={true}
        showsMyLocationButton={false}
        showsCompass={true}
        showsScale={true}
        mapType="standard"
        userInterfaceStyle="dark"
      >
        <Marker
          coordinate={{
            latitude: location.latitude,
            longitude: location.longitude,
          }}
          title="Your Location"
          description={`Lat: ${location.latitude.toFixed(4)}, Lon: ${location.longitude.toFixed(4)}`}
          pinColor={Colors.dark.success}
        >
          <View style={styles.userLocationMarker}>
            <MapPin size={24} color={Colors.dark.success} fill={Colors.dark.success} />
          </View>
        </Marker>

        {flights.map((flight: FlightData) => (
          <Marker
            key={flight.icao24}
            coordinate={{
              latitude: flight.latitude,
              longitude: flight.longitude,
            }}
            title={flight.callsign || 'Unknown'}
            description={`Altitude: ${formatAltitude(flight.altitude)}\nSpeed: ${Math.round(flight.velocity * 1.944)} kts\nHeading: ${Math.round(flight.heading)}°`}
            anchor={{ x: 0.5, y: 0.5 }}
            rotation={flight.heading}
          >
            <View
              style={[
                styles.flightMarker,
                {
                  borderColor: flight.isVisible ? Colors.dark.warning : Colors.dark.primary,
                },
              ]}
            >
              <Plane
                size={16}
                color={flight.isVisible ? Colors.dark.warning : Colors.dark.primary}
                fill={flight.isVisible ? Colors.dark.warning : Colors.dark.primary}
              />
            </View>
          </Marker>
        ))}
      </MapView>

      <View style={styles.legendContainer}>
        <View style={styles.legendItem}>
          <MapPin size={16} color={Colors.dark.success} />
          <Text style={styles.legendText}>Your Location</Text>
        </View>
        <View style={styles.legendItem}>
          <Plane size={16} color={Colors.dark.primary} />
          <Text style={styles.legendText}>Flights ({flights.length})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendDot, { backgroundColor: Colors.dark.warning }]} />
          <Text style={styles.legendText}>Visible ({visibleFlights.length})</Text>
        </View>
      </View>

      {isLoadingFlights && (
        <View style={styles.loadingBadge}>
          <ActivityIndicator size="small" color={Colors.dark.primary} />
          <Text style={styles.loadingBadgeText}>Updating flights...</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  map: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.dark.textSecondary,
  },
  userLocationMarker: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  flightMarker: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.dark.surface,
    borderWidth: 2,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  legendContainer: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
    backgroundColor: Colors.dark.surface,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  legendText: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  loadingBadge: {
    position: 'absolute',
    bottom: 16,
    left: 16,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.dark.overlay,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  loadingBadgeText: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
    fontWeight: '600',
  },
});
