import { apiRequest } from './client';
import { fetch as expoFetch } from 'expo/fetch';
import { File } from 'expo-file-system';
import type { ApiEnvelope } from './types';
import type { StoredSession } from '../auth/session';
import type { Inquiry, Property, User } from '../../types';

export interface ApiListing {
  id: string;
  source: 'native' | 'legacy_property';
  source_id: string;
  read_only: boolean;
  reference?: string | null;
  title: string;
  provider: { id: string; name: string; phone?: string | null; verified: boolean; type?: string | null };
  type: string;
  listing_type?: string | null;
  bhk?: number | null;
  bedrooms_label?: string | null;
  bathrooms?: number | null;
  price: number;
  price_display?: string | null;
  deposit?: number | null;
  area_sqft?: number | null;
  area_unit?: string | null;
  furnishing?: string | null;
  city: string;
  location: string;
  address?: string | null;
  description?: string | null;
  amenities: string[];
  image_url?: string | null;
  images: string[];
  status: string;
  posted_at?: string | null;
  views_count?: number;
  inquiries_count?: number;
  details?: Record<string, unknown>;
}

export interface ApiInquiry {
  id: string;
  status: string;
  channel: string;
  customer_name?: string | null;
  customer_phone?: string | null;
  customer_email?: string | null;
  message?: string | null;
  move_in_date?: string | null;
  created_at?: string | null;
  property?: ApiListing | null;
}

type ApiAccount = StoredSession['account'] & {
  country_code: string;
  profile: Record<string, unknown>;
  avatar_url?: string | null;
};

export interface ProfileUpdate {
  name?: string;
  email?: string;
  company_name?: string;
  avatar_url?: string;
  preferred_city?: string | null;
  location_prompted?: boolean;
  role?: 'client' | 'builder' | 'owner' | 'broker';
  profile?: Record<string, unknown>;
}

const fallbackImage = 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';

export function mapAccount(account: StoredSession['account']): User {
  return {
    id: account.id,
    name: account.name || account.company_name || 'InvestorMart User',
    email: account.email || '',
    phone: account.phone,
    role: ['builder', 'owner', 'broker'].includes(account.role) ? 'builder' : 'customer',
    providerType: account.provider_type || (
      account.role === 'builder' || account.role === 'owner' || account.role === 'broker' ? account.role : undefined
    ),
    companyName: account.company_name || undefined,
  };
}

export function mapListing(listing: ApiListing): Property {
  const type = listing.type as Property['type'];
  const furnishing = listing.furnishing ? (listing.furnishing as Property['furnishing']) : undefined;
  const rawDetails = listing.details && typeof listing.details === 'object' ? listing.details : {};
  const detailKeysToHide = new Set(['has_video', 'video_url', 'builder_name', 'builder_overview', 'legacy_project_id']);
  const extraDetails: Record<string, string> = {};
  for (const [key, val] of Object.entries(rawDetails)) {
    if (!detailKeysToHide.has(key) && val !== null && val !== undefined && String(val).trim() !== '') {
      extraDetails[key] = String(val).trim();
    }
  }
  const videoUrl = typeof rawDetails['video_url'] === 'string' && rawDetails['video_url'].trim() !== ''
    ? rawDetails['video_url'].trim()
    : undefined;
  const developerName = typeof rawDetails['builder_name'] === 'string' && rawDetails['builder_name'].trim() !== ''
    ? rawDetails['builder_name'].trim()
    : undefined;
  const builderOverview = typeof rawDetails['builder_overview'] === 'string' && rawDetails['builder_overview'].trim() !== ''
    ? rawDetails['builder_overview'].trim()
    : undefined;

  return {
    id: listing.id,
    source: listing.source,
    sourceId: listing.source_id,
    readOnly: listing.read_only,
    reference: listing.reference || undefined,
    title: listing.title,
    builderId: listing.provider?.id || '',
    builderName: listing.provider?.name || '',
    builderPhone: listing.provider?.phone || '',
    builderVerified: Boolean(listing.provider?.verified),
    builderType: listing.provider?.type || undefined,
    developerName,
    builderOverview,
    type,
    listingType: listing.listing_type?.toLowerCase().includes('rent') ? 'Rent' : 'Sale',
    bhk: (listing.bhk != null && listing.bhk > 0) ? listing.bhk : undefined,
    bedroomsLabel: listing.bedrooms_label || undefined,
    bathrooms: (listing.bathrooms != null && listing.bathrooms > 0) ? listing.bathrooms : undefined,
    rent: listing.price || 0,
    priceDisplay: listing.price_display || undefined,
    deposit: (listing.deposit != null && listing.deposit > 0) ? listing.deposit : undefined,
    areaSqft: (listing.area_sqft != null && listing.area_sqft > 0) ? listing.area_sqft : undefined,
    areaUnit: listing.area_unit || undefined,
    furnishing,
    city: listing.city || '',
    location: listing.location || '',
    address: listing.address || undefined,
    description: listing.description || undefined,
    amenities: Array.isArray(listing.amenities) ? listing.amenities : [],
    imageUrl: listing.image_url || fallbackImage,
    additionalImages: (listing.images || []).filter((image) => image !== listing.image_url),
    hasVideo: Boolean(rawDetails['has_video'] || videoUrl),
    videoUrl,
    status: listing.status as Property['status'],
    postedDate: listing.posted_at || '',
    viewsCount: listing.views_count || 0,
    inquiriesCount: listing.inquiries_count || 0,
    extraDetails: Object.keys(extraDetails).length > 0 ? extraDetails : undefined,
  };
}

export function mapInquiry(inquiry: ApiInquiry): Inquiry {
  const property = inquiry.property ? mapListing(inquiry.property) : undefined;
  return {
    id: inquiry.id,
    channel: inquiry.channel.toUpperCase() as Inquiry['channel'],
    propertyId: property?.id || '',
    propertyTitle: property?.title || 'Property',
    propertyRent: property?.rent || 0,
    propertyLocation: property?.location,
    propertyImage: property?.imageUrl,
    customerName: inquiry.customer_name || 'InvestorMart client',
    customerPhone: inquiry.customer_phone || '',
    customerEmail: inquiry.customer_email || '',
    message: inquiry.message || `${inquiry.channel} enquiry`,
    moveInDate: inquiry.move_in_date || undefined,
    createdAt: inquiry.created_at || '',
    status: inquiry.status as Inquiry['status'],
  };
}

export interface OtpChallenge {
  challenge_id: string;
  expires_at: string;
  resend_after_seconds: number;
}

export async function requestOtp(phone: string, countryCode = '+91'): Promise<OtpChallenge> {
  const response = await apiRequest<OtpChallenge>('auth/otp/request', {
    method: 'POST',
    body: { phone, country_code: countryCode },
  });
  return response.data;
}

export async function verifyOtp(challengeId: string, phone: string, otp: string): Promise<StoredSession> {
  const response = await apiRequest<{ access_token: string; account: ApiAccount }>('auth/otp/verify', {
    method: 'POST', body: { challenge_id: challengeId, phone, otp },
  });
  return { accessToken: response.data.access_token, account: response.data.account };
}

export async function updateMyProfile(token: string, updates: ProfileUpdate): Promise<StoredSession['account']> {
  const response = await apiRequest<{ account: ApiAccount }>('me', { method: 'PATCH', body: updates, accessToken: token });
  return response.data.account;
}

export async function fetchListings(query = ''): Promise<Property[]> {
  const all: ApiListing[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const params = new URLSearchParams(query);
    if (!params.has('per_page')) params.set('per_page', '200');
    params.set('page', String(page));

    const response = await apiRequest<ApiListing[]>(`listings?${params.toString()}`);
    all.push(...response.data);

    const pagination = response.meta?.pagination as
      | { last_page?: number; lastPage?: number }
      | undefined;
    lastPage = pagination?.last_page ?? pagination?.lastPage ?? 1;
    page += 1;
  } while (page <= lastPage);

  return all.map(mapListing);
}

export async function fetchFavorites(token: string): Promise<Property[]> {
  const response = await apiRequest<{ listings: ApiListing[] }>('favorites', { accessToken: token });
  return response.data.listings.map(mapListing);
}

export async function toggleFavorite(token: string, property: Property): Promise<boolean> {
  if (!property.source || !property.sourceId) throw new Error('This property cannot be saved.');
  const response = await apiRequest<{ is_favorite: boolean }>(`favorites/${property.source}/${property.sourceId}`, { method: 'PUT', accessToken: token });
  return response.data.is_favorite;
}

export async function submitInquiry(token: string, property: Property, payload: { channel: 'form' | 'call' | 'whatsapp'; name?: string; phone?: string; email?: string; message?: string; move_in_date?: string }): Promise<Inquiry> {
  if (!property.source || !property.sourceId) throw new Error('This property cannot receive enquiries.');
  const response = await apiRequest<{ inquiry: ApiInquiry }>('inquiries', {
    method: 'POST', accessToken: token,
    body: { listing_source: property.source, listing_id: property.sourceId, ...payload },
  });
  return mapInquiry(response.data.inquiry);
}

export async function fetchProviderDashboard(token: string): Promise<{ listings: Property[]; capacity: { total: number; active: number; plan_hold: number } }> {
  const response = await apiRequest<{ listings: ApiListing[]; listing_capacity: { total: number; active: number; plan_hold: number } }>('provider/dashboard', { accessToken: token });
  return { listings: response.data.listings.map(mapListing), capacity: response.data.listing_capacity };
}

export async function fetchProviderInquiries(token: string): Promise<Inquiry[]> {
  const response = await apiRequest<{ inquiries: ApiInquiry[] }>('provider/inquiries', { accessToken: token });
  return response.data.inquiries.map(mapInquiry);
}

export async function updateInquiryStatus(token: string, id: string, status: string): Promise<void> {
  await apiRequest(`provider/inquiries/${id}/status`, { method: 'PATCH', accessToken: token, body: { status: status.toLowerCase() } });
}

export async function createProviderListing(token: string, payload: Record<string, unknown>): Promise<Property> {
  const response = await apiRequest<{ listing: ApiListing }>('provider/listings', { method: 'POST', accessToken: token, body: payload });
  return mapListing(response.data.listing);
}

export type PropertyUploadInput = {
  uri: string;
  filename: string;
  contentType: 'image/jpeg' | 'image/png' | 'image/webp';
  sizeBytes: number;
};

type PresignedUpload = {
  upload_url: string;
  object_key: string;
  expires_at: string;
  headers?: Record<string, string>;
};

/** Uploads a selected device image directly to S3 using a short-lived API URL. */
export async function uploadLegacyPropertyImage(token: string, image: PropertyUploadInput): Promise<string> {
  const response = await apiRequest<{ upload: PresignedUpload }>('provider/property-media/upload-url', {
    method: 'POST', accessToken: token,
    body: { filename: image.filename, content_type: image.contentType, size_bytes: image.sizeBytes },
  });
  const upload = response.data.upload;
  const file = new File(image.uri);
  if (!file.exists) throw new Error('The selected property image is no longer available. Please select it again.');
  const headers = Object.fromEntries(
    Object.entries(upload.headers ?? {}).filter(([name]) => name.toLowerCase() !== 'host'),
  );
  headers['Content-Type'] = image.contentType;
  const result = await expoFetch(upload.upload_url, {
    method: 'PUT',
    headers,
    body: file,
  });
  if (!result.ok) throw new Error('Unable to upload a property image. Please try again.');
  return upload.object_key;
}

export type ProviderListingStatusAction = 'paused' | 'archived' | 'restore' | 'delete';

export async function updateProviderListingStatus(token: string, property: Property, status: ProviderListingStatusAction): Promise<Property> {
  const response = await apiRequest<{ listing: ApiListing }>(`provider/listings/${property.sourceId}/status`, { method: 'PATCH', accessToken: token, body: { status } });
  return mapListing(response.data.listing);
}

export async function logout(token: string): Promise<void> {
  await apiRequest('auth/logout', { method: 'POST', accessToken: token });
}

export async function fetchAdminOverview(token: string): Promise<{ pending: Property[]; inquiries: Inquiry[] }> {
  const [listings, inquiries] = await Promise.all([
    apiRequest<{ listings: ApiListing[] }>('admin/listings?approval_status=pending', { accessToken: token }),
    apiRequest<{ inquiries: ApiInquiry[] }>('admin/inquiries?per_page=20', { accessToken: token }),
  ]);
  return { pending: listings.data.listings.map(mapListing), inquiries: inquiries.data.inquiries.map(mapInquiry) };
}

export async function reviewListing(token: string, property: Property, decision: 'approved' | 'rejected'): Promise<void> {
  if (!property.sourceId) throw new Error('This property cannot be reviewed.');
  await apiRequest(`admin/listings/${property.sourceId}/review`, { method: 'PATCH', accessToken: token, body: { decision } });
}

export type { ApiEnvelope };

export async function fetchCities(): Promise<string[]> {
  const response = await apiRequest<{ cities: Array<{ id: number; city: string | null }> }>('property-masters/cities');
  const seen = new Set<string>();
  const result: string[] = [];

  for (const row of response.data.cities || []) {
    const name = (row.city || '').trim();
    if (!name) continue;
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(name);
    }
  }

  return result;
}
