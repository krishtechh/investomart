import React, { useState } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { Bath, BedDouble, Heart, MapPin, Maximize, ShieldCheck } from 'lucide-react-native';

import { Property } from '../../../types';

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80';

interface PropertyCardProps {
  property: Property;
  onPress: () => void;
  onFavoriteToggle?: () => void;
  isFavorite?: boolean;
  variant?: 'grid' | 'list';
}

export const PropertyCard: React.FC<PropertyCardProps> = ({
  property,
  onPress,
  onFavoriteToggle,
  isFavorite = false,
  variant = 'grid',
}) => {
  const [imageError, setImageError] = useState(false);

  const hasBhk = property.bhk != null && property.bhk > 0;
  const hasBaths = property.bathrooms != null && property.bathrooms > 0;
  const hasArea = property.areaSqft != null && property.areaSqft > 0;
  const hasAnySpecs = hasBhk || hasBaths || hasArea;

  const formattedLocation = property.location
    ? property.city && !property.location.toLowerCase().includes(property.city.toLowerCase())
      ? `${property.location}, ${property.city}`
      : property.location
    : property.city || '';

  const priceText = property.priceDisplay
    ? property.priceDisplay
    : property.rent > 0
    ? `₹${property.rent.toLocaleString('en-IN')}`
    : '';

  const bhkText = property.bedroomsLabel
    ? property.bedroomsLabel.toLowerCase().includes('bhk')
      ? property.bedroomsLabel
      : `${property.bedroomsLabel} BHK`
    : `${property.bhk} BHK`;

  const areaUnitLabel = property.areaUnit || 'sq.ft';
  const imageSource = { uri: imageError || !property.imageUrl ? FALLBACK_IMAGE : property.imageUrl };

  const renderSpecs = () => {
    if (!hasAnySpecs) return null;
    return (
      <View className="flex-row items-center mt-2 flex-wrap gap-y-1">
        {hasBhk && (
          <View className="flex-row items-center mr-3">
            <BedDouble size={13} color="#111827" />
            <Text className="ml-1 text-[11px] text-slate-600 font-medium">{bhkText}</Text>
          </View>
        )}
        {hasBaths && (
          <View className="flex-row items-center mr-3">
            <Bath size={13} color="#111827" />
            <Text className="ml-1 text-[11px] text-slate-600 font-medium">{property.bathrooms} Baths</Text>
          </View>
        )}
        {hasArea && (
          <View className="flex-row items-center">
            <Maximize size={12} color="#111827" />
            <Text className="ml-1 text-[11px] text-slate-600 font-medium">
              {property.areaSqft!.toLocaleString('en-IN')} {areaUnitLabel}
            </Text>
          </View>
        )}
      </View>
    );
  };

  const renderBadges = () => {
    const hasFurnishing = Boolean(property.furnishing && property.furnishing.trim() !== '');
    const hasType = Boolean(property.type);
    const hasVerified = Boolean(property.builderVerified);

    if (!hasFurnishing && !hasType && !hasVerified) return null;

    return (
      <View className="flex-row items-center mt-2 flex-wrap gap-1.5">
        {hasType && (
          <View className="bg-slate-100 rounded-full px-2 py-0.5">
            <Text className="text-[9px] font-semibold text-slate-700">{property.type}</Text>
          </View>
        )}
        {hasFurnishing && (
          <View className="bg-slate-100 rounded-full px-2 py-0.5">
            <Text className="text-[9px] font-semibold text-slate-600">{property.furnishing}</Text>
          </View>
        )}
        {hasVerified && (
          <View className="bg-emerald-50 rounded-full px-2 py-0.5 flex-row items-center">
            <ShieldCheck size={10} color="#16a34a" />
            <Text className="ml-1 text-[9px] font-semibold text-emerald-700">Verified</Text>
          </View>
        )}
      </View>
    );
  };

  // List Variant (used in Explore / Search Results)
  if (variant === 'list') {
    return (
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={onPress}
        className="flex-row bg-white rounded-2xl border border-slate-100 p-2.5 mb-3 shadow-xs"
      >
        <View className="relative">
          <Image
            source={imageSource}
            onError={() => setImageError(true)}
            className="w-36 h-32 rounded-xl bg-slate-100"
            resizeMode="cover"
          />
          {property.listingType && (
            <View className="absolute bottom-2 left-2 bg-white/95 px-2 py-0.5 rounded-full shadow-2xs">
              <Text className="text-[10px] font-bold text-slate-950">
                {property.listingType === 'Rent' ? 'For Rent' : 'For Sale'}
              </Text>
            </View>
          )}
        </View>

        <View className="flex-1 px-3 py-0.5 justify-between">
          <View>
            <View className="flex-row items-start justify-between">
              <Text className="flex-1 text-sm font-bold leading-5 text-slate-950 mr-1" numberOfLines={2}>
                {property.title}
              </Text>
              {onFavoriteToggle && (
                <TouchableOpacity onPress={onFavoriteToggle} className="p-1" hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                  <Heart
                    size={18}
                    color={isFavorite ? '#ef4444' : '#111827'}
                    fill={isFavorite ? '#ef4444' : 'none'}
                  />
                </TouchableOpacity>
              )}
            </View>

            {formattedLocation ? (
              <View className="flex-row items-center mt-1">
                <MapPin size={12} color="#64748b" />
                <Text className="ml-1 text-[11px] text-slate-500" numberOfLines={1}>
                  {formattedLocation}
                </Text>
              </View>
            ) : null}

            {priceText ? (
              <Text className="text-base font-black text-slate-950 mt-1.5">
                {priceText}
                {!property.priceDisplay && property.listingType === 'Rent' && (
                  <Text className="text-xs font-normal text-slate-500"> /month</Text>
                )}
              </Text>
            ) : null}

            {renderSpecs()}
          </View>

          {renderBadges()}
        </View>
      </TouchableOpacity>
    );
  }

  // Grid Variant (used in Recommended Carousel on Home)
  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onPress}
      className="w-56 mr-3 overflow-hidden rounded-2xl bg-white border border-slate-100 shadow-xs"
    >
      <View className="relative">
        <Image
          source={imageSource}
          onError={() => setImageError(true)}
          className="w-full h-32 bg-slate-100"
          resizeMode="cover"
        />
        {property.listingType && (
          <View className="absolute bottom-2 left-2 bg-white/95 px-2 py-0.5 rounded-full shadow-2xs">
            <Text className="text-[10px] font-bold text-slate-950">
              {property.listingType === 'Rent' ? 'For Rent' : 'For Sale'}
            </Text>
          </View>
        )}
        {onFavoriteToggle && (
          <TouchableOpacity
            onPress={onFavoriteToggle}
            className="absolute top-2 right-2 w-8 h-8 bg-white/95 rounded-full items-center justify-center shadow-xs"
          >
            <Heart
              size={16}
              color={isFavorite ? '#ef4444' : '#111827'}
              fill={isFavorite ? '#ef4444' : 'none'}
            />
          </TouchableOpacity>
        )}
      </View>

      <View className="p-3">
        <Text className="text-sm font-bold text-slate-950" numberOfLines={1}>
          {property.title}
        </Text>

        {formattedLocation ? (
          <View className="flex-row items-center mt-1">
            <MapPin size={11} color="#64748b" />
            <Text className="ml-1 text-[11px] text-slate-500" numberOfLines={1}>
              {formattedLocation}
            </Text>
          </View>
        ) : null}

        {priceText ? (
          <Text className="text-base font-black text-slate-950 mt-1.5">
            {priceText}
            {!property.priceDisplay && property.listingType === 'Rent' && (
              <Text className="text-xs font-normal text-slate-500"> /month</Text>
            )}
          </Text>
        ) : null}

        {renderSpecs()}
        {renderBadges()}
      </View>
    </TouchableOpacity>
  );
};
