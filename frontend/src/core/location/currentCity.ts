import * as Location from 'expo-location';

const CITY_ALIASES: Record<string, string> = {
  'new delhi': 'Delhi',
  'gurgaon': 'Gurugram',
  'bengaluru': 'Bangalore',
};

function normalizeCityName(raw: string, availableCities?: string[]): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';

  const alias = CITY_ALIASES[trimmed.toLowerCase()];
  const candidate = alias || trimmed;

  if (availableCities && availableCities.length > 0) {
    const exactMatch = availableCities.find(
      (city) => city.toLowerCase() === candidate.toLowerCase(),
    );
    if (exactMatch) return exactMatch;

    const rawMatch = availableCities.find(
      (city) => city.toLowerCase() === trimmed.toLowerCase(),
    );
    if (rawMatch) return rawMatch;
  }

  return candidate;
}

/**
 * Requests foreground location access and resolves the user's current city name.
 * Returns null if permission is denied or location cannot be determined.
 */
export async function detectCurrentCity(availableCities?: string[]): Promise<string | null> {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      return null;
    }

    const position =
      (await Location.getLastKnownPositionAsync({ maxAge: 300_000 })) ??
      (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));

    if (!position) {
      return null;
    }

    const places = await Location.reverseGeocodeAsync({
      latitude: position.coords.latitude,
      longitude: position.coords.longitude,
    });

    const place = places[0];
    if (!place) {
      return null;
    }

    const rawCity = place.city || place.subregion || place.district || place.region || '';
    const resolved = normalizeCityName(rawCity, availableCities);

    return resolved || null;
  } catch {
    return null;
  }
}
