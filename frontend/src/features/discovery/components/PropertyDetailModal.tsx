import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  Image,
  ScrollView,
  TouchableOpacity,
  Modal,
  Alert,
  Linking,
  Share,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Property, BuilderProfile } from '../../../types';
import { BuilderProfileModal } from '../../broker/components/BuilderProfileModal';
import {
  ArrowLeft,
  Heart,
  Share2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  MapPin,
  BedDouble,
  Bath,
  Maximize,
  ShieldCheck,
  Video,
  Phone,
  MessageSquare,
  CheckCircle2,
  Calendar,
  Layers,
  Building,
} from 'lucide-react-native';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80';

const DETAIL_LABELS: Record<string, string> = {
  possession_status: 'Possession',
  property_age: 'Property Age',
  floor: 'Floor',
  balconies: 'Balconies',
  facing: 'Facing',
  overlooking: 'Overlooking',
  ownership: 'Ownership',
  transaction_type: 'Transaction',
  parking: 'Parking',
  booking_amount: 'Booking Amount',
  price_breakup: 'Price Note',
  maintenance: 'Maintenance',
  unit_no: 'Unit No.',
  flooring: 'Flooring',
  water_availability: 'Water Supply',
  electricity_status: 'Electricity',
  additional_rooms: 'Extra Rooms',
};

interface PropertyDetailModalProps {
  property: Property | null;
  visible: boolean;
  onClose: () => void;
  onApplyRent: (property: Property) => void;
  onOpenMessages: () => void;
  onRecordContact?: (property: Property, channel: 'call' | 'whatsapp') => Promise<boolean>;
  isFavorite?: boolean;
  onToggleFavorite?: (propertyId: string) => void;
  allProperties?: Property[];
}

export const PropertyDetailModal: React.FC<PropertyDetailModalProps> = ({
  property,
  visible,
  onClose,
  onApplyRent,
  onOpenMessages,
  onRecordContact,
  isFavorite = false,
  onToggleFavorite,
  allProperties = [],
}) => {
  const insets = useSafeAreaInsets();
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [showBuilderProfile, setShowBuilderProfile] = useState(false);

  useEffect(() => {
    setActiveImageIndex(0);
    setFailedImages({});
  }, [property?.id]);

  if (!property) return null;

  const rawImages = [property.imageUrl, ...(property.additionalImages || [])].filter(Boolean);
  const allImages = rawImages.length > 0 ? Array.from(new Set(rawImages)) : [FALLBACK_IMAGE];

  const handlePrevImage = () => {
    setActiveImageIndex((prev) => (prev > 0 ? prev - 1 : allImages.length - 1));
  };

  const handleNextImage = () => {
    setActiveImageIndex((prev) => (prev < allImages.length - 1 ? prev + 1 : 0));
  };

  const handleCall = () => {
    if (!property.builderPhone) {
      Alert.alert('Phone unavailable', 'This provider has not shared a contact phone number.');
      return;
    }
    Alert.alert('Contact Provider', `Call ${property.builderName || 'provider'} at ${property.builderPhone}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Call Now',
        onPress: async () => {
          if (onRecordContact && !(await onRecordContact(property, 'call'))) return;
          await Linking.openURL(`tel:${property.builderPhone}`);
        },
      },
    ]);
  };

  const handleWhatsApp = () => {
    if (!property.builderPhone) {
      Alert.alert('WhatsApp unavailable', 'This provider has not shared a contact phone number.');
      return;
    }
    Alert.alert('WhatsApp Provider', `Send a WhatsApp message to ${property.builderName || 'provider'}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Open WhatsApp',
        onPress: async () => {
          if (onRecordContact && !(await onRecordContact(property, 'whatsapp'))) return;
          const phone = property.builderPhone!.replace(/\D/g, '');
          const message = encodeURIComponent(
            `Hello ${property.builderName || ''}, I am interested in ${property.title} on InvestorMart.`
          );
          await Linking.openURL(`whatsapp://send?phone=${phone}&text=${message}`);
        },
      },
    ]);
  };

  const handleVideoTour = async () => {
    if (property.videoUrl) {
      await Linking.openURL(property.videoUrl);
      return;
    }
    Alert.alert('Video Tour', 'No walkthrough video link is attached for this property.');
  };

  const providerDisplayName = property.builderName || property.developerName || '';
  const hasBuilderSection = Boolean(providerDisplayName || property.builderPhone || property.builderOverview);
  const hasDeveloperSubline = Boolean(
    property.developerName &&
      property.builderName &&
      property.developerName.toLowerCase() !== property.builderName.toLowerCase()
  );

  const builderRoleLabel = property.builderVerified
    ? property.builderType === 'broker'
      ? 'Verified Broker Partner'
      : 'Verified Builder Partner'
    : property.builderType === 'broker'
    ? 'Broker Partner'
    : property.builderType === 'owner'
    ? 'Property Owner'
    : 'Property Provider';

  const currentBuilderProfile: BuilderProfile = {
    id: property.builderId || 'bld_unknown',
    name: providerDisplayName || 'Property Provider',
    tagline: builderRoleLabel,
    verified: Boolean(property.builderVerified),
    projectsCount: '',
    citiesCount: '',
    customersCount: '',
    rating: 4.8,
    aboutText: property.builderOverview || '',
    phone: property.builderPhone || '',
    email: '',
  };

  const builderListings = providerDisplayName
    ? allProperties.filter(
        (p) => p.builderName && p.builderName.toLowerCase() === providerDisplayName.toLowerCase()
      )
    : [];

  const topInset = Math.max(insets.top, Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const bottomInset = Math.max(insets.bottom, 16);

  // Collect available specifications from SQL data
  const hasBhk = property.bhk != null && property.bhk > 0;
  const hasBathrooms = property.bathrooms != null && property.bathrooms > 0;
  const hasArea = property.areaSqft != null && property.areaSqft > 0;
  const hasFurnishing = Boolean(property.furnishing && property.furnishing.trim() !== '');
  const hasDeposit = property.deposit != null && property.deposit > 0;
  const hasType = Boolean(property.type);

  const bhkDisplay = property.bedroomsLabel
    ? property.bedroomsLabel.toLowerCase().includes('bhk')
      ? property.bedroomsLabel
      : `${property.bedroomsLabel} BHK`
    : `${property.bhk} BHK`;

  const areaUnitLabel = property.areaUnit || 'sq.ft';

  const specsList = [
    hasBhk ? { key: 'bhk', label: 'Bedrooms', value: bhkDisplay, Icon: BedDouble } : null,
    hasBathrooms ? { key: 'bath', label: 'Bathrooms', value: `${property.bathrooms} Baths`, Icon: Bath } : null,
    hasArea
      ? { key: 'area', label: 'Area', value: `${property.areaSqft!.toLocaleString('en-IN')} ${areaUnitLabel}`, Icon: Maximize }
      : null,
    hasFurnishing ? { key: 'furn', label: 'Furnishing', value: property.furnishing!, Icon: Layers } : null,
    hasDeposit
      ? { key: 'dep', label: 'Deposit', value: `₹${property.deposit!.toLocaleString('en-IN')}`, Icon: Calendar }
      : null,
    hasType ? { key: 'type', label: 'Property Type', value: property.type, Icon: Building } : null,
  ].filter(Boolean) as {
    key: string;
    label: string;
    value: string;
    Icon: React.ComponentType<{ size: number; color: string }>;
  }[];

  const extraDetailEntries = property.extraDetails
    ? Object.entries(property.extraDetails)
        .filter(([key, val]) => Boolean(DETAIL_LABELS[key] || key) && Boolean(val && val.trim() !== ''))
        .map(([key, val]) => ({
          key,
          label: DETAIL_LABELS[key] || key.replace(/_/g, ' '),
          value: val,
        }))
    : [];

  const hasAmenities = Boolean(property.amenities && property.amenities.length > 0);
  const hasDescription = Boolean(property.description && property.description.trim() !== '');
  const formattedLocation = property.location
    ? property.city && !property.location.toLowerCase().includes(property.city.toLowerCase())
      ? `${property.location}, ${property.city}`
      : property.location
    : property.city || '';

  const priceFormatted = property.priceDisplay
    ? property.priceDisplay
    : property.rent > 0
    ? property.listingType === 'Rent'
      ? `₹${property.rent.toLocaleString('en-IN')} /month`
      : `₹${property.rent.toLocaleString('en-IN')}`
    : '';

  const currentImageUri = failedImages[activeImageIndex]
    ? FALLBACK_IMAGE
    : allImages[activeImageIndex] || FALLBACK_IMAGE;

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View className="flex-1 bg-white" style={{ paddingTop: topInset }}>
        {/* Top Header Navigation Bar */}
        <View className="flex-row items-center justify-between px-5 py-3 border-b border-slate-100 bg-white">
          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center"
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={18} color="#0f172a" />
          </TouchableOpacity>

          <View className="flex-1" />

          {/* Action Icons */}
          <View className="flex-row items-center">
            {onToggleFavorite && (
              <TouchableOpacity
                onPress={() => onToggleFavorite(property.id)}
                activeOpacity={0.7}
                className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center mr-2"
              >
                <Heart
                  size={18}
                  color={isFavorite ? '#ef4444' : '#0f172a'}
                  fill={isFavorite ? '#ef4444' : 'none'}
                />
              </TouchableOpacity>
            )}

            <TouchableOpacity
              onPress={() =>
                Share.share({
                  message: `Check out ${property.title} in ${property.city}${priceFormatted ? ` for ${priceFormatted}` : ''} on InvestorMart.`,
                })
              }
              activeOpacity={0.7}
              className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center"
            >
              <Share2 size={17} color="#0f172a" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Scrollable Page Body */}
        <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
          {/* Main Photo Gallery Carousel */}
          <View className="relative w-full h-72 bg-slate-900">
            <Image
              source={{ uri: currentImageUri }}
              onError={() =>
                setFailedImages((prev) => ({
                  ...prev,
                  [activeImageIndex]: true,
                }))
              }
              className="w-full h-full"
              resizeMode="cover"
            />

            {/* Carousel Arrows */}
            {allImages.length > 1 && (
              <>
                <TouchableOpacity
                  onPress={handlePrevImage}
                  activeOpacity={0.8}
                  className="absolute left-3 top-1/2 -mt-5 w-10 h-10 rounded-full bg-black/50 items-center justify-center z-10 border border-white/20"
                  accessibilityLabel="Previous photo"
                >
                  <ChevronLeft size={22} color="#ffffff" />
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={handleNextImage}
                  activeOpacity={0.8}
                  className="absolute right-3 top-1/2 -mt-5 w-10 h-10 rounded-full bg-black/50 items-center justify-center z-10 border border-white/20"
                  accessibilityLabel="Next photo"
                >
                  <ChevronRight size={22} color="#ffffff" />
                </TouchableOpacity>
              </>
            )}

            {/* Video Tour Button */}
            {property.videoUrl ? (
              <TouchableOpacity
                onPress={handleVideoTour}
                activeOpacity={0.8}
                className="absolute bottom-3 right-3 bg-black/75 px-3 py-1.5 rounded-full flex-row items-center border border-white/20"
              >
                <Video size={14} color="#ffffff" />
                <Text className="text-xs font-bold text-white ml-1.5">Watch Video</Text>
              </TouchableOpacity>
            ) : null}

            {/* Photo Counter Badge */}
            {allImages.length > 1 && (
              <View className="absolute bottom-3 left-3 bg-black/60 px-3 py-1 rounded-full">
                <Text className="text-white text-xs font-semibold">
                  {activeImageIndex + 1} / {allImages.length}
                </Text>
              </View>
            )}
          </View>

          {/* Thumbnail Strip */}
          {allImages.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="px-4 py-2 bg-slate-50 border-b border-slate-100"
            >
              {allImages.map((img, idx) => (
                <TouchableOpacity
                  key={idx}
                  onPress={() => setActiveImageIndex(idx)}
                  className={`mr-2 rounded-xl overflow-hidden border-2 ${
                    activeImageIndex === idx ? 'border-slate-950' : 'border-transparent'
                  }`}
                >
                  <Image
                    source={{ uri: failedImages[idx] ? FALLBACK_IMAGE : img }}
                    onError={() => setFailedImages((prev) => ({ ...prev, [idx]: true }))}
                    className="w-16 h-12"
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Property Details Body */}
          <View className="p-5">
            {/* Badges Row */}
            <View className="flex-row items-center flex-wrap gap-1.5 mb-2.5">
              {property.listingType && (
                <View className="bg-slate-950 px-2.5 py-1 rounded-full">
                  <Text className="text-[10px] font-bold text-white">
                    {property.listingType === 'Rent' ? 'For Rent' : 'For Sale'}
                  </Text>
                </View>
              )}
              {property.type && (
                <View className="bg-slate-100 px-2.5 py-1 rounded-full">
                  <Text className="text-[10px] font-bold text-slate-700">{property.type}</Text>
                </View>
              )}
              {property.reference && (
                <View className="bg-slate-100 px-2.5 py-1 rounded-full">
                  <Text className="text-[10px] font-semibold text-slate-500">Ref: {property.reference}</Text>
                </View>
              )}
            </View>

            {/* Title */}
            <Text className="text-xl font-bold text-slate-900 leading-snug mb-2">
              {property.title}
            </Text>

            {/* Price Row */}
            {priceFormatted ? (
              <View className="mb-4">
                <Text className="text-2xl font-black text-slate-950">{priceFormatted}</Text>
              </View>
            ) : null}

            {/* Location & Address Badge */}
            {formattedLocation || property.address ? (
              <View className="flex-row items-start mb-5 bg-slate-50 p-3.5 rounded-2xl border border-slate-200/70">
                <MapPin size={17} color="#0f172a" className="mt-0.5" />
                <View className="ml-2.5 flex-1">
                  {formattedLocation ? (
                    <Text className="text-xs font-bold text-slate-900">{formattedLocation}</Text>
                  ) : null}
                  {property.address && property.address !== formattedLocation ? (
                    <Text className="text-[11px] text-slate-500 mt-0.5 leading-normal">
                      {property.address}
                    </Text>
                  ) : null}
                </View>
              </View>
            ) : null}

            {/* Specifications Grid: ONLY rendered if at least 1 spec is present */}
            {specsList.length > 0 && (
              <View className="mb-5">
                <Text className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Property Specifications
                </Text>
                <View className="flex-row flex-wrap justify-between">
                  {specsList.map(({ key, label, value, Icon }) => (
                    <View
                      key={key}
                      className="w-[48%] bg-slate-50 p-3.5 rounded-2xl border border-slate-100 mb-2.5 flex-row items-center"
                    >
                      <Icon size={20} color="#0f172a" />
                      <View className="ml-2.5 flex-1">
                        <Text className="text-[10px] font-medium text-slate-500">{label}</Text>
                        <Text className="text-sm font-bold text-slate-800" numberOfLines={1}>
                          {value}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Extra SQL Details: ONLY rendered if present in SQL */}
            {extraDetailEntries.length > 0 && (
              <View className="mb-6">
                <Text className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Additional Details
                </Text>
                <View className="bg-slate-50 rounded-2xl border border-slate-100 px-4 py-1">
                  {extraDetailEntries.map((item, idx) => (
                    <View
                      key={item.key}
                      className={`flex-row justify-between items-center py-2.5 ${
                        idx < extraDetailEntries.length - 1 ? 'border-b border-slate-200/70' : ''
                      }`}
                    >
                      <Text className="text-xs text-slate-500 font-medium capitalize">{item.label}</Text>
                      <Text className="text-xs text-slate-900 font-bold max-w-[60%] text-right">
                        {item.value}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Description: ONLY rendered if present in SQL */}
            {hasDescription && (
              <View className="mb-6">
                <Text className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                  About this Property
                </Text>
                <Text className="text-sm text-slate-600 leading-relaxed">{property.description}</Text>
              </View>
            )}

            {/* Amenities Grid: ONLY rendered if present in SQL */}
            {hasAmenities && (
              <View className="mb-6">
                <Text className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Amenities ({property.amenities!.length})
                </Text>
                <View className="flex-row flex-wrap">
                  {property.amenities!.map((amenity, idx) => (
                    <View
                      key={idx}
                      className="flex-row items-center bg-slate-50 border border-slate-200/80 px-3.5 py-2 rounded-full mr-2 mb-2"
                    >
                      <CheckCircle2 size={14} color="#10b981" />
                      <Text className="text-xs font-semibold text-slate-700 ml-1.5">{amenity}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Builder / Provider Info: ONLY rendered if present in SQL */}
            {hasBuilderSection && (
              <View className="mb-6">
                <Text className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
                  Provider / Builder Info
                </Text>
                <View className="bg-slate-50 p-4 rounded-3xl border border-slate-200/80">
                  {providerDisplayName ? (
                    <TouchableOpacity
                      onPress={() => setShowBuilderProfile(true)}
                      activeOpacity={0.8}
                      className="flex-row items-center mb-3"
                    >
                      <View className="w-12 h-12 rounded-full bg-slate-950 items-center justify-center shadow-xs">
                        <Building size={22} color="#f59e0b" />
                      </View>
                      <View className="ml-3 flex-1">
                        <View className="flex-row items-center">
                          <Text className="text-base font-bold text-slate-900" numberOfLines={1}>
                            {providerDisplayName}
                          </Text>
                          {property.builderVerified && (
                            <ShieldCheck size={16} color="#10b981" className="ml-1.5" />
                          )}
                        </View>
                        <Text className="text-xs text-slate-500">{builderRoleLabel}</Text>
                        {hasDeveloperSubline ? (
                          <Text className="text-[11px] font-medium text-slate-600 mt-0.5">
                            Developer: {property.developerName}
                          </Text>
                        ) : null}
                      </View>
                    </TouchableOpacity>
                  ) : null}

                  {/* Real Builder Overview from SQL (only if present) */}
                  {property.builderOverview ? (
                    <View className="mb-3">
                      <Text numberOfLines={3} className="text-xs text-slate-600 leading-relaxed font-normal">
                        {property.builderOverview}
                      </Text>

                      <TouchableOpacity
                        onPress={() => setShowBuilderProfile(true)}
                        activeOpacity={0.7}
                        className="flex-row items-center mt-1 py-0.5"
                      >
                        <Text className="text-xs font-bold text-slate-900 mr-1">Read More</Text>
                        <ChevronDown size={14} color="#0f172a" />
                      </TouchableOpacity>
                    </View>
                  ) : null}

                  {/* Provider Action Buttons: Only if phone is available */}
                  {property.builderPhone ? (
                    <View className="flex-row items-center pt-3 border-t border-slate-200/80">
                      <TouchableOpacity
                        onPress={handleWhatsApp}
                        activeOpacity={0.88}
                        className="flex-1 bg-slate-950 py-3 px-4 rounded-full flex-row items-center justify-center mr-2 active:opacity-90"
                      >
                        <MessageSquare size={15} color="#ffffff" />
                        <Text className="text-xs font-bold text-white ml-2">Message</Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        onPress={handleCall}
                        activeOpacity={0.8}
                        className="flex-1 bg-white border border-slate-300 py-3 px-4 rounded-full flex-row items-center justify-center active:bg-slate-50 ml-1"
                      >
                        <Phone size={15} color="#0f172a" />
                        <Text className="text-xs font-bold text-slate-900 ml-2">Call Now</Text>
                      </TouchableOpacity>
                    </View>
                  ) : null}
                </View>
              </View>
            )}
          </View>
        </ScrollView>

        {/* Sticky Bottom Footer Action Bar */}
        <View
          style={{ paddingBottom: bottomInset }}
          className="pt-3 px-5 bg-white border-t border-slate-100 shadow-2xl flex-row items-center justify-between"
        >
          {property.builderPhone ? (
            <TouchableOpacity
              onPress={handleCall}
              activeOpacity={0.8}
              className="flex-1 bg-white border border-slate-300 py-3.5 px-4 rounded-full flex-row items-center justify-center shadow-2xs active:bg-slate-50 mr-2"
            >
              <Phone size={16} color="#0f172a" />
              <Text className="text-sm font-bold text-slate-950 ml-2">Call</Text>
            </TouchableOpacity>
          ) : null}

          <TouchableOpacity
            onPress={() => onApplyRent(property)}
            activeOpacity={0.88}
            className="flex-1 bg-slate-950 py-3.5 px-4 rounded-full flex-row items-center justify-center shadow-md active:opacity-90 ml-1"
          >
            <Calendar size={16} color="#ffffff" />
            <Text className="text-sm font-bold text-white ml-2">
              {property.listingType === 'Sale' ? 'Enquire / Visit' : 'Book / Rent Now'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Builder Profile Page Modal */}
        {providerDisplayName ? (
          <BuilderProfileModal
            visible={showBuilderProfile}
            onClose={() => setShowBuilderProfile(false)}
            builderProfile={currentBuilderProfile}
            builderProperties={builderListings.length > 0 ? builderListings : [property]}
            onSelectProperty={() => {
              setShowBuilderProfile(false);
            }}
            favoriteIds={isFavorite ? [property.id] : []}
            onToggleFavorite={onToggleFavorite}
            onOpenMessages={onOpenMessages}
          />
        ) : null}
      </View>
    </Modal>
  );
};
