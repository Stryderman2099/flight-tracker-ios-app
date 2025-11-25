import { StyleSheet, View, Text, FlatList, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import { Stack } from 'expo-router';
import { useState, useMemo, useCallback, memo } from 'react';
import { Plane, Navigation, MapPin, ArrowUp, ArrowDown } from 'lucide-react-native';
import { useFlights } from '@/providers/FlightProvider';
import { FlightData } from '@/types/flight';
import Colors from '@/constants/colors';
import { formatAltitude, formatSpeed, formatDistance, getCardinalDirection } from '@/utils/flight';

const FlightCard = memo(({ 
  item, 
  isSelected, 
  onPress 
}: { 
  item: FlightData; 
  isSelected: boolean; 
  onPress: () => void;
}) => {
  const isClimbing = item.verticalRate > 0.5;
  const isDescending = item.verticalRate < -0.5;

  return (
    <TouchableOpacity
      style={[styles.flightCard, isSelected && styles.flightCardSelected]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.flightHeader}>
        <View style={styles.flightCallsign}>
          <Plane size={20} color={Colors.dark.primary} style={{ transform: [{ rotate: `${item.heading}deg` }] }} />
          <Text style={styles.callsignText}>{item.callsign}</Text>
          {item.isVisible && <View style={styles.visibleIndicator} />}
        </View>
        <View style={styles.flightDistance}>
          <MapPin size={14} color={Colors.dark.textMuted} />
          <Text style={styles.distanceText}>{formatDistance(item.distance || 0)}</Text>
        </View>
      </View>

      <View style={styles.flightStats}>
        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Altitude</Text>
          <View style={styles.statValue}>
            <Text style={styles.statText}>{formatAltitude(item.altitude)}</Text>
            {isClimbing && <ArrowUp size={12} color={Colors.dark.success} />}
            {isDescending && <ArrowDown size={12} color={Colors.dark.warning} />}
          </View>
        </View>

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Speed</Text>
          <Text style={styles.statText}>{formatSpeed(item.velocity)}</Text>
        </View>

        <View style={styles.statItem}>
          <Text style={styles.statLabel}>Heading</Text>
          <View style={styles.statValue}>
            <Navigation size={14} color={Colors.dark.textSecondary} style={{ transform: [{ rotate: `${item.heading}deg` }] }} />
            <Text style={styles.statText}>{getCardinalDirection(item.heading)}</Text>
          </View>
        </View>
      </View>

      {isSelected && (
        <View style={styles.flightDetails}>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Bearing</Text>
            <Text style={styles.detailValue}>{Math.round(item.bearing || 0)}° {getCardinalDirection(item.bearing || 0)}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Elevation</Text>
            <Text style={styles.detailValue}>{Math.round(item.elevation || 0)}°</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Country</Text>
            <Text style={styles.detailValue}>{item.country}</Text>
          </View>
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>ICAO24</Text>
            <Text style={styles.detailValue}>{item.icao24.toUpperCase()}</Text>
          </View>
        </View>
      )}
    </TouchableOpacity>
  );
});

FlightCard.displayName = 'FlightCard';


export default function FlightsScreen() {
  const { flights, location, isLoadingFlights, isRefetchingFlights, locationError, refetchFlights } = useFlights();
  const [selectedFlight, setSelectedFlight] = useState<string | null>(null);

  const headerOptions = useMemo(() => ({
    title: 'Flights',
    headerShown: true,
    headerStyle: {
      backgroundColor: Colors.dark.surface,
    },
    headerTintColor: Colors.dark.text,
    headerTitleStyle: {
      fontWeight: '700' as const,
    },
  }), []);

  const visibleFlights = useMemo(() => flights.filter((f) => f.isVisible), [flights]);

  const handleFlightPress = useCallback((icao24: string) => {
    setSelectedFlight((prev) => prev === icao24 ? null : icao24);
  }, []);

  const renderFlightCard = useCallback(({ item }: { item: FlightData }) => {
    return (
      <FlightCard
        item={item}
        isSelected={selectedFlight === item.icao24}
        onPress={() => handleFlightPress(item.icao24)}
      />
    );
  }, [selectedFlight, handleFlightPress]);


  const keyExtractor = useCallback((item: FlightData) => item.icao24, []);

  if (locationError) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={headerOptions} />
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>Location Error</Text>
          <Text style={styles.errorSubtext}>{locationError}</Text>
        </View>
      </View>
    );
  }

  if (!location) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={headerOptions} />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.dark.primary} />
          <Text style={styles.loadingText}>Getting your location...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen options={headerOptions} />
      
      <View style={styles.statsBar}>
        <View style={styles.statGroup}>
          <Text style={styles.statsLabel}>Total</Text>
          <Text style={styles.statsValue}>{flights.length}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statGroup}>
          <Text style={styles.statsLabel}>Visible</Text>
          <Text style={[styles.statsValue, styles.visibleCount]}>{visibleFlights.length}</Text>
        </View>
        <View style={styles.statDivider} />
        <View style={styles.statGroup}>
          <Text style={styles.statsLabel}>Location</Text>
          <Text style={styles.statsValue}>
            {location.latitude.toFixed(2)}°, {location.longitude.toFixed(2)}°
          </Text>
        </View>
      </View>

      {isLoadingFlights && !isRefetchingFlights ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={Colors.dark.primary} />
          <Text style={styles.loadingText}>Loading flights...</Text>
        </View>
      ) : flights.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Plane size={48} color={Colors.dark.textMuted} />
          <Text style={styles.emptyText}>No flights detected</Text>
          <Text style={styles.emptySubtext}>Waiting for aircraft in your area...</Text>
        </View>
      ) : (
        <FlatList
          data={flights}
          renderItem={renderFlightCard}
          keyExtractor={keyExtractor}
          contentContainerStyle={styles.listContent}
          initialNumToRender={15}
          maxToRenderPerBatch={10}
          windowSize={5}
          removeClippedSubviews={true}
          updateCellsBatchingPeriod={50}
          refreshControl={
            <RefreshControl
              refreshing={isRefetchingFlights}
              onRefresh={refetchFlights}
              tintColor={Colors.dark.primary}
              colors={[Colors.dark.primary]}
            />
          }
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  statsBar: {
    flexDirection: 'row' as const,
    backgroundColor: Colors.dark.surface,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center' as const,
    justifyContent: 'space-around' as const,
    borderBottomWidth: 1,
    borderBottomColor: Colors.dark.border,
  },
  statGroup: {
    alignItems: 'center' as const,
    flex: 1,
  },
  statDivider: {
    width: 1,
    height: 24,
    backgroundColor: Colors.dark.border,
  },
  statsLabel: {
    fontSize: 10,
    color: Colors.dark.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  statsValue: {
    fontSize: 14,
    color: Colors.dark.text,
    fontWeight: '600' as const,
  },
  visibleCount: {
    color: Colors.dark.success,
  },
  listContent: {
    padding: 16,
    gap: 12,
  },
  flightCard: {
    backgroundColor: Colors.dark.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  flightCardSelected: {
    borderColor: Colors.dark.primary,
    backgroundColor: Colors.dark.surfaceLight,
  },
  flightHeader: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
    marginBottom: 12,
  },
  flightCallsign: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 8,
  },
  callsignText: {
    fontSize: 18,
    fontWeight: '700' as const,
    color: Colors.dark.text,
  },
  visibleIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.dark.success,
  },
  flightDistance: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  distanceText: {
    fontSize: 12,
    color: Colors.dark.textMuted,
  },
  flightStats: {
    flexDirection: 'row' as const,
    justifyContent: 'space-around' as const,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
  },
  statItem: {
    alignItems: 'center' as const,
    gap: 4,
  },
  statLabel: {
    fontSize: 10,
    color: Colors.dark.textMuted,
    textTransform: 'uppercase' as const,
    letterSpacing: 0.5,
  },
  statValue: {
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 4,
  },
  statText: {
    fontSize: 14,
    color: Colors.dark.text,
    fontWeight: '600' as const,
  },
  flightDetails: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: Colors.dark.border,
    gap: 8,
  },
  detailRow: {
    flexDirection: 'row' as const,
    justifyContent: 'space-between' as const,
    alignItems: 'center' as const,
  },
  detailLabel: {
    fontSize: 12,
    color: Colors.dark.textSecondary,
  },
  detailValue: {
    fontSize: 12,
    color: Colors.dark.text,
    fontWeight: '600' as const,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    gap: 12,
  },
  loadingText: {
    fontSize: 16,
    color: Colors.dark.textSecondary,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    gap: 12,
    padding: 32,
  },
  emptyText: {
    fontSize: 18,
    color: Colors.dark.text,
    fontWeight: '600' as const,
  },
  emptySubtext: {
    fontSize: 14,
    color: Colors.dark.textMuted,
    textAlign: 'center' as const,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center' as const,
    alignItems: 'center' as const,
    gap: 8,
    padding: 32,
  },
  errorText: {
    fontSize: 18,
    color: Colors.dark.danger,
    fontWeight: '600' as const,
  },
  errorSubtext: {
    fontSize: 14,
    color: Colors.dark.textSecondary,
    textAlign: 'center' as const,
  },
});
