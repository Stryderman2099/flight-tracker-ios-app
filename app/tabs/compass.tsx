import { StyleSheet, View, Text, Dimensions, Platform, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { useEffect, useState, useRef } from 'react';
import { Magnetometer, Accelerometer } from 'expo-sensors';
import { useFlights } from '@/providers/FlightProvider';
import Colors from '@/constants/colors';
import { Plane, Navigation2, Crosshair } from 'lucide-react-native';
import { formatAltitude, formatDistance } from '@/utils/flight';
import { FlightData } from '@/types/flight';

const { width, height } = Dimensions.get('window');
const COMPASS_SIZE = Math.min(width, height) * 0.7;

export default function CompassScreen() {
  const { flights, location } = useFlights();
  const [heading, setHeading] = useState<number>(0);
  const [pitch, setPitch] = useState<number>(0);
  const [isAvailable, setIsAvailable] = useState<boolean>(true);
  
  const previousHeading = useRef<number>(0);

  useEffect(() => {
    if (Platform.OS === 'web') {
      setIsAvailable(false);
      return;
    }

    let magnetometerSubscription: any;
    let accelerometerSubscription: any;

    Magnetometer.isAvailableAsync().then((available) => {
      if (!available) {
        setIsAvailable(false);
        return;
      }

      Magnetometer.setUpdateInterval(100);
      magnetometerSubscription = Magnetometer.addListener((data) => {
        const { x, y } = data;
        
        let rawAngle = Math.atan2(y, x) * (180 / Math.PI);
        rawAngle = (rawAngle + 360) % 360;
        
        let currentHeading = previousHeading.current;
        let diff = rawAngle - currentHeading;
        
        if (diff > 180) diff -= 360;
        if (diff < -180) diff += 360;
        
        const smoothedHeading = currentHeading + diff * 0.3;
        const finalHeading = (smoothedHeading + 360) % 360;
        
        previousHeading.current = finalHeading;
        setHeading(finalHeading);
      });
    });

    Accelerometer.isAvailableAsync().then((available) => {
      if (!available) return;

      Accelerometer.setUpdateInterval(100);
      accelerometerSubscription = Accelerometer.addListener((data) => {
        const { x, y, z } = data;
        const magnitude = Math.sqrt(x * x + y * y + z * z);
        
        if (magnitude > 0) {
          const pitchAngle = Math.asin(Math.max(-1, Math.min(1, y / magnitude))) * (180 / Math.PI);
          setPitch(pitchAngle);
        }
      });
    });

    return () => {
      if (magnetometerSubscription) magnetometerSubscription.remove();
      if (accelerometerSubscription) accelerometerSubscription.remove();
    };
  }, []);

  if (!location) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Compass' }} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.dark.primary} />
          <Text style={styles.loadingText}>Getting your location...</Text>
        </View>
      </View>
    );
  }

  if (!isAvailable) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: 'Compass' }} />
        <View style={styles.errorContainer}>
          <Crosshair size={48} color={Colors.dark.textMuted} />
          <Text style={styles.errorText}>Sensors Not Available</Text>
          <Text style={styles.errorSubtext}>
            {Platform.OS === 'web'
              ? 'Compass requires device sensors. Please use on mobile.'
              : 'Your device does not support required sensors.'}
          </Text>
        </View>
      </View>
    );
  }

  const visibleFlights = flights.filter((f: FlightData) => f.isVisible).slice(0, 5);
  const nearestFlight = visibleFlights[0];

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: 'Compass' }} />

      <View style={styles.headingDisplay}>
        <Text style={styles.headingValue}>{Math.round(heading)}°</Text>
        <Text style={styles.headingLabel}>{getCardinalDirection(heading)}</Text>
      </View>

      <View style={styles.compassContainer}>
        <View
          style={[
            styles.compass,
            {
              transform: [{ rotate: `${-heading}deg` }],
            },
          ]}
        >
          <View style={styles.compassRing}>
            {['N', 'E', 'S', 'W'].map((dir, index) => {
              const angle = index * 90;
              const isNorth = dir === 'N';
              return (
                <View
                  key={dir}
                  style={[
                    styles.compassMarker,
                    {
                      transform: [
                        { rotate: `${angle}deg` },
                        { translateY: -COMPASS_SIZE / 2 + 20 },
                      ],
                    },
                  ]}
                >
                  <Text style={[styles.compassText, isNorth && styles.compassTextNorth]}>
                    {dir}
                  </Text>
                </View>
              );
            })}

            {visibleFlights.map((flight: FlightData) => {
              const bearing = flight.bearing || 0;
              const distance = flight.distance || 0;
              const maxDistance = 150;
              const distanceRatio = Math.min(distance / maxDistance, 1);
              const radius = (COMPASS_SIZE / 2 - 40) * (1 - distanceRatio * 0.5);

              return (
                <View
                  key={flight.icao24}
                  style={[
                    styles.flightMarker,
                    {
                      transform: [
                        { rotate: `${bearing}deg` },
                        { translateY: -radius },
                      ],
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.flightIcon,
                      {
                        transform: [{ rotate: `${flight.heading - bearing}deg` }],
                      },
                    ]}
                  >
                    <Plane size={16} color={Colors.dark.primary} />
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.compassCenter}>
            <View style={styles.centerDot} />
          </View>
        </View>

        <View style={styles.northIndicator}>
          <Navigation2 size={32} color={Colors.dark.danger} />
        </View>
      </View>

      {nearestFlight ? (
        <View style={styles.flightInfo}>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Nearest Flight</Text>
            <Text style={styles.infoValue}>{nearestFlight.callsign}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Distance</Text>
            <Text style={styles.infoValue}>{formatDistance(nearestFlight.distance || 0)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Altitude</Text>
            <Text style={styles.infoValue}>{formatAltitude(nearestFlight.altitude)}</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Bearing</Text>
            <Text style={styles.infoValue}>{Math.round(nearestFlight.bearing || 0)}°</Text>
          </View>
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Elevation</Text>
            <Text style={styles.infoValue}>{Math.round(nearestFlight.elevation || 0)}°</Text>
          </View>
        </View>
      ) : (
        <View style={styles.flightInfo}>
          <Text style={styles.noFlightsText}>No visible flights</Text>
          <Text style={styles.noFlightsSubtext}>Point your device toward the sky when flights are nearby</Text>
        </View>
      )}

      <View style={styles.pitchIndicator}>
        <Text style={styles.pitchText}>Pitch: {Math.round(pitch)}°</Text>
      </View>
    </View>
  );
}

function getCardinalDirection(degrees: number): string {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(degrees / 22.5) % 16;
  return directions[index];
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  headingDisplay: {
    alignItems: 'center',
    paddingTop: 20,
    paddingBottom: 10,
  },
  headingValue: {
    fontSize: 48,
    fontWeight: '700',
    color: Colors.dark.text,
    fontVariant: ['tabular-nums'] as any,
  },
  headingLabel: {
    fontSize: 18,
    color: Colors.dark.textSecondary,
    fontWeight: '600',
  },
  compassContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  compass: {
    width: COMPASS_SIZE,
    height: COMPASS_SIZE,
    borderRadius: COMPASS_SIZE / 2,
    borderWidth: 2,
    borderColor: Colors.dark.border,
    backgroundColor: Colors.dark.surface,
    justifyContent: 'center',
    alignItems: 'center',
  },
  compassRing: {
    position: 'absolute',
    width: '100%',
    height: '100%',
  },
  compassMarker: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -12,
    marginTop: -12,
  },
  compassText: {
    fontSize: 20,
    fontWeight: '700',
    color: Colors.dark.textSecondary,
  },
  compassTextNorth: {
    color: Colors.dark.danger,
    fontSize: 24,
  },
  compassCenter: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: Colors.dark.surfaceLight,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: Colors.dark.border,
  },
  centerDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: Colors.dark.primary,
  },
  northIndicator: {
    position: 'absolute',
    top: 20,
  },
  flightMarker: {
    position: 'absolute',
    left: '50%',
    top: '50%',
    marginLeft: -12,
    marginTop: -12,
  },
  flightIcon: {
    padding: 4,
    backgroundColor: Colors.dark.overlay,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.primary,
  },
  flightInfo: {
    backgroundColor: Colors.dark.surface,
    margin: 16,
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 8,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  infoLabel: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
  },
  infoValue: {
    fontSize: 14,
    color: Colors.dark.text,
    fontWeight: '600',
  },
  noFlightsText: {
    fontSize: 16,
    color: Colors.dark.text,
    fontWeight: '600',
    textAlign: 'center',
  },
  noFlightsSubtext: {
    fontSize: 12,
    color: Colors.dark.textMuted,
    textAlign: 'center',
    marginTop: 4,
  },
  pitchIndicator: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
    backgroundColor: Colors.dark.overlay,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  pitchText: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
    fontWeight: '600',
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 12,
    padding: 32,
  },
  errorText: {
    fontSize: 18,
    color: Colors.dark.text,
    fontWeight: '600',
  },
  errorSubtext: {
    fontSize: 14,
    color: Colors.dark.textMuted,
    textAlign: 'center',
  },
});
