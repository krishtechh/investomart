import * as SecureStore from 'expo-secure-store';

const SESSION_KEY = 'investormart.session.v1';
const LOCATION_PREF_KEY = 'investormart.location_pref.v1';

export interface StoredSession {
  accessToken: string;
  account: {
    id: string;
    phone: string;
    name?: string | null;
    email?: string | null;
    role: 'client' | 'builder' | 'owner' | 'broker' | 'admin';
    provider_type?: 'builder' | 'owner' | 'broker' | null;
    company_name?: string | null;
    preferred_city?: string | null;
    location_prompted?: boolean;
    is_admin: boolean;
    requires_role_selection?: boolean;
  };
}

export interface StoredLocationPreference {
  city: string;
  prompted: boolean;
}

export async function readSession(): Promise<StoredSession | null> {
  const serialized = await SecureStore.getItemAsync(SESSION_KEY);
  if (!serialized) return null;

  try {
    return JSON.parse(serialized) as StoredSession;
  } catch {
    await SecureStore.deleteItemAsync(SESSION_KEY);
    return null;
  }
}

export async function saveSession(session: StoredSession): Promise<void> {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}

export async function readLocationPreference(): Promise<StoredLocationPreference | null> {
  const serialized = await SecureStore.getItemAsync(LOCATION_PREF_KEY);
  if (!serialized) return null;

  try {
    return JSON.parse(serialized) as StoredLocationPreference;
  } catch {
    await SecureStore.deleteItemAsync(LOCATION_PREF_KEY);
    return null;
  }
}

export async function saveLocationPreference(pref: StoredLocationPreference): Promise<void> {
  await SecureStore.setItemAsync(LOCATION_PREF_KEY, JSON.stringify(pref));
}
