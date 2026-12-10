import React, { useMemo, useState } from 'react';
import { Image, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  ArrowLeft,
  Bell,
  Briefcase,
  Building2,
  ChevronDown,
  DoorOpen,
  Heart,
  Home,
  Layers,
  MapPin,
  Search,
  SlidersHorizontal,
  Sparkles,
  Store,
  Trees,
  X,
} from 'lucide-react-native';
import Svg, { Defs, LinearGradient as SvgGradient, Stop, Rect } from 'react-native-svg';

import { FilterState, Property } from '../../../types';
import { PropertyCard } from './PropertyCard';
import { LocationPickerModal } from '../../../shared/components/LocationPickerModal';

interface CustomerHomeProps {
  properties: Property[];
  onSelectProperty: (property: Property) => void;
  onOpenFilter: () => void;
  filters: FilterState;
  onUpdateFilters?: (filters: FilterState) => void;
  onClearFilters: () => void;
  favoriteIds: string[];
  onToggleFavorite: (propertyId: string) => void;
  onGoBack?: () => void;
  onSeeAll?: () => void;
  mode?: 'home' | 'results' | 'saved';
  cities?: string[];
}

type IconComponent = React.ComponentType<{ size: number; color: string }>;

function getCategoryIcon(type: string): IconComponent {
  const lower = type.toLowerCase();
  if (lower === 'all') return SlidersHorizontal;
  if (lower.includes('villa')) return Home;
  if (lower.includes('sco')) return Store;
  if (lower.includes('plot') || lower.includes('land')) return Trees;
  if (lower.includes('floor') || lower.includes('house') || lower.includes('bungalow')) return Layers;
  if (lower.includes('commercial') || lower.includes('office')) return Briefcase;
  if (lower.includes('studio')) return DoorOpen;
  return Building2;
}

function getLocationPhoto(city: string): string {
  const lower = city.toLowerCase();
  if (lower === 'all cities') {
    return 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=400&q=80';
  }
  if (lower.includes('greater noida')) {
    return 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=400&q=80';
  }
  if (lower.includes('noida')) {
    return 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=400&q=80';
  }
  if (lower.includes('goa')) {
    return 'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?auto=format&fit=crop&w=400&q=80';
  }
  if (lower.includes('delhi')) {
    return 'https://images.unsplash.com/photo-1587474260584-136574528ed5?auto=format&fit=crop&w=400&q=80';
  }
  if (lower.includes('gurugram') || lower.includes('gurgaon')) {
    return 'https://images.unsplash.com/photo-1477959858617-67f85cf4f1df?auto=format&fit=crop&w=400&q=80';
  }
  return 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?auto=format&fit=crop&w=400&q=80';
}

function parseTimestamp(value?: string): number {
  if (!value) return 0;
  const normalized = value.includes('T') ? value : value.replace(' ', 'T');
  const parsed = Date.parse(normalized);
  return Number.isNaN(parsed) ? 0 : parsed;
}

export const CustomerHome: React.FC<CustomerHomeProps> = ({
  properties,
  onSelectProperty,
  onOpenFilter,
  filters,
  onUpdateFilters,
  onClearFilters,
  favoriteIds,
  onToggleFavorite,
  onGoBack,
  onSeeAll,
  mode = 'home',
  cities,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCity, setSelectedCity] = useState('All Cities');
  const [selectedType, setSelectedType] = useState('All');
  const [showLocationModal, setShowLocationModal] = useState(false);
  const isSaved = mode === 'saved';
  const isResults = mode === 'results' || isSaved;

  const activeCity = filters.city || selectedCity || 'All Cities';
  const handleSelectCity = (city: string) => {
    setSelectedCity(city);
    if (onUpdateFilters) {
      onUpdateFilters({ ...filters, city });
    } else {
      filters.city = city;
    }
  };

  const categoryTiles = useMemo(() => {
    const counts = new Map<string, number>();
    for (const property of properties) {
      if (property.status !== 'ACTIVE' || !property.type) continue;
      const typeName = property.type.trim();
      if (!typeName) continue;
      counts.set(typeName, (counts.get(typeName) ?? 0) + 1);
    }

    const dynamicTypes = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([typeName]) => ({
        id: typeName,
        label: typeName,
        Icon: getCategoryIcon(typeName),
      }));

    return [{ id: 'All', label: 'All', Icon: SlidersHorizontal }, ...dynamicTypes];
  }, [properties]);

  const popularLocations = useMemo(() => {
    const counts = new Map<string, number>();
    let totalActive = 0;
    for (const property of properties) {
      if (property.status !== 'ACTIVE') continue;
      totalActive += 1;
      const cityName = (property.city || '').trim();
      if (!cityName) continue;
      counts.set(cityName, (counts.get(cityName) ?? 0) + 1);
    }

    const cityList = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, count]) => ({ name, count }));

    return [{ name: 'All Cities', count: totalActive }, ...cityList];
  }, [properties]);

  const visibleProperties = useMemo(
    () =>
      properties.filter((property) => {
        const search = (filters.searchQuery || searchQuery).trim().toLowerCase();
        const matchesSearch =
          !search ||
          [property.title, property.location, property.city, property.builderName]
            .filter((val): val is string => Boolean(val))
            .some((value) => value.toLowerCase().includes(search));
        const typeLower = property.type.toLowerCase();
        const matchesType =
          selectedType === 'All' ||
          property.type.toLowerCase() === selectedType.toLowerCase() ||
          (selectedType === 'Apartment' && typeLower.includes('apartment')) ||
          (selectedType === 'Villa' && typeLower.includes('villa')) ||
          (selectedType === 'Plot' && (typeLower.includes('plot') || typeLower.includes('land'))) ||
          (selectedType === 'Bungalow' && (typeLower.includes('house') || typeLower.includes('bungalow') || typeLower.includes('floor'))) ||
          (selectedType === 'Commercial' && typeLower.includes('commercial')) ||
          (selectedType === 'Studio Apartment' && typeLower.includes('studio'));

        const matchesCityFilter =
          activeCity === 'All Cities' ||
          activeCity === 'New Delhi, India' ||
          !activeCity ||
          property.city.toLowerCase() === activeCity.toLowerCase();

        const filterTypeLower = filters.propertyType.toLowerCase();
        const matchesFilterModalType =
          filters.propertyType === 'All' ||
          typeLower === filterTypeLower ||
          (filterTypeLower === 'apartment' && typeLower.includes('apartment')) ||
          (filterTypeLower === 'villa' && typeLower.includes('villa')) ||
          (filterTypeLower === 'plot' && (typeLower.includes('plot') || typeLower.includes('land'))) ||
          (filterTypeLower === 'bungalow' && (typeLower.includes('house') || typeLower.includes('bungalow') || typeLower.includes('floor'))) ||
          (filterTypeLower === 'commercial' && typeLower.includes('commercial')) ||
          (filterTypeLower === 'studio' && typeLower.includes('studio'));

        return (
          property.status === 'ACTIVE' &&
          matchesSearch &&
          matchesType &&
          matchesCityFilter &&
          matchesFilterModalType &&
          (filters.bhk === null || property.bhk === filters.bhk) &&
          (filters.minRent == null || property.rent >= filters.minRent) &&
          (filters.maxRent == null || property.rent <= filters.maxRent) &&
          (filters.minArea == null || (property.areaSqft != null && property.areaSqft >= filters.minArea)) &&
          (filters.maxArea == null || (property.areaSqft != null && property.areaSqft <= filters.maxArea)) &&
          (filters.furnishing === 'All' || property.furnishing === filters.furnishing) &&
          (filters.selectedAmenities.length === 0 ||
            (property.amenities != null &&
              filters.selectedAmenities.every((item) =>
                property.amenities!.some((a) => a.toLowerCase().includes(item.toLowerCase()))
              ))) &&
          (!isSaved || favoriteIds.includes(property.id))
        );
      }),
    [activeCity, favoriteIds, filters, isSaved, properties, searchQuery, selectedType]
  );

  const resetAll = () => {
    setSearchQuery('');
    setSelectedCity('All Cities');
    setSelectedType('All');
    onClearFilters();
  };

  const searchBox = (
    <View className="flex-row items-center bg-white rounded-full border border-slate-100/90 px-4 py-2.5 shadow-xl shadow-slate-200/50 mt-2 mb-3">
      <Search size={20} color="#1e293b" />
      <TextInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search by location, society or property..."
        placeholderTextColor="#94a3b8"
        className="flex-1 text-sm font-medium text-slate-900 ml-3 py-1.5 p-0"
      />
      {searchQuery ? (
        <TouchableOpacity onPress={() => setSearchQuery('')} className="mr-1">
          <X size={16} color="#64748b" />
        </TouchableOpacity>
      ) : null}
      <TouchableOpacity
        onPress={onOpenFilter}
        activeOpacity={0.8}
        className="w-10 h-10 rounded-full bg-slate-100/90 items-center justify-center ml-2"
        accessibilityLabel="Open filters"
      >
        <SlidersHorizontal size={18} color="#0f172a" />
      </TouchableOpacity>
    </View>
  );

  const sortedVisibleProperties = useMemo(() => {
    return [...visibleProperties].sort((a, b) => parseTimestamp(b.postedDate) - parseTimestamp(a.postedDate));
  }, [visibleProperties]);

  const recommendedProperties = useMemo(() => {
    return sortedVisibleProperties.slice(0, 10);
  }, [sortedVisibleProperties]);

  // Explore Results Mode View
  if (isResults) {
    return (
      <ScrollView className="flex-1 bg-white" showsVerticalScrollIndicator={false}>
        {/* Explore Top Navigation Header */}
        <View className="px-5 pt-4 pb-3 border-b border-slate-100">
          <View className="flex-row items-center justify-between mb-4">
            <TouchableOpacity
              onPress={onGoBack || resetAll}
              activeOpacity={0.7}
              className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center"
              accessibilityLabel="Go back"
            >
              <ArrowLeft size={18} color="#0f172a" />
            </TouchableOpacity>

            <Text className="flex-1 text-center text-lg font-bold text-slate-950">
              {isSaved ? 'Favorites' : 'Explore Properties'}
            </Text>

            <View className="w-9 h-9" />
          </View>

          {/* Search Input Bar with Filter Button Trigger */}
          {searchBox}

          {/* Horizontal Category Cards matching real DB property types */}
          {!isSaved && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-3.5 -mx-1 px-1">
              {categoryTiles.map(({ id, label, Icon }) => {
                const isSelected = selectedType === id;
                return (
                  <TouchableOpacity
                    key={id}
                    onPress={() => setSelectedType(id)}
                    activeOpacity={0.8}
                    className={`min-w-[84px] px-3.5 h-16 rounded-2xl items-center justify-center mr-2.5 border ${
                      isSelected
                        ? 'bg-slate-950 border-slate-950 shadow-xs'
                        : 'bg-slate-100/70 border-slate-200/30'
                    }`}
                  >
                    <Icon size={18} color={isSelected ? '#ffffff' : '#1e293b'} />
                    <Text
                      className={`text-[11px] font-semibold mt-1 ${
                        isSelected ? 'text-white' : 'text-slate-800'
                      }`}
                    >
                      {label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}
        </View>

        {/* Property List Results */}
        <View className="px-5 pt-4">
          <View className="mb-3">
            <Text className="text-sm font-bold text-slate-900">
              {sortedVisibleProperties.length} {sortedVisibleProperties.length === 1 ? 'Property' : 'Properties'} Found
            </Text>
          </View>

          {sortedVisibleProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              variant="list"
              onPress={() => onSelectProperty(property)}
              isFavorite={favoriteIds.includes(property.id)}
              onFavoriteToggle={() => onToggleFavorite(property.id)}
            />
          ))}

          {!visibleProperties.length && (
            <View className="items-center py-20">
              <Heart size={30} color="#cbd5e1" />
              <Text className="mt-3 text-base font-bold text-slate-900">
                {isSaved ? 'No saved properties yet' : 'No properties found'}
              </Text>
              <TouchableOpacity onPress={resetAll} className="mt-4 bg-slate-950 px-5 py-3 rounded-2xl">
                <Text className="text-white text-xs font-bold">Reset filters</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    );
  }

  return (
    <ScrollView className="flex-1 bg-white" showsVerticalScrollIndicator={false}>
      <View className="px-5 pt-4">
        {/* Location & Bell Header */}
        <View className="flex-row items-center justify-between mb-4">
          <TouchableOpacity onPress={() => setShowLocationModal(true)} activeOpacity={0.75}>
            <Text className="text-xs text-slate-500 font-medium">Location</Text>
            <View className="flex-row items-center mt-0.5">
              <MapPin size={16} color="#111827" fill="#111827" />
              <Text className="text-sm font-bold text-slate-950 ml-1 mr-1">
                {activeCity}
              </Text>
              <ChevronDown size={16} color="#111827" />
            </View>
          </TouchableOpacity>
          <View className="relative w-11 h-11 rounded-full bg-slate-50 items-center justify-center">
            <Bell size={20} color="#111827" />
            <View className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full" />
          </View>
        </View>

        {/* LocationPickerModal */}
        <LocationPickerModal
          visible={showLocationModal}
          onClose={() => setShowLocationModal(false)}
          selectedCity={activeCity}
          onSelectCity={handleSelectCity}
          cities={cities}
        />

        {/* Hero Arch Section (Fully Blended into White Background as shown in Mockup) */}
        <View className="relative h-56 mb-1 justify-center overflow-hidden">
          {/* Right-Side Arch House Image with SVG Linear Gradient Mask */}
          <View className="absolute right-0 top-0 bottom-0 w-[58%] overflow-hidden rounded-t-[140px] rounded-bl-[60px]">
            <Image
              source={{
                uri: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80',
              }}
              className="w-full h-full"
              resizeMode="cover"
            />
            {/* SVG Left-to-Right Fade Gradient Overlay into White */}
            <View className="absolute inset-0">
              <Svg height="100%" width="100%">
                <Defs>
                  <SvgGradient id="heroLeftFade" x1="0" y1="0" x2="1" y2="0">
                    <Stop offset="0" stopColor="#ffffff" stopOpacity="1" />
                    <Stop offset="0.35" stopColor="#ffffff" stopOpacity="0.8" />
                    <Stop offset="0.75" stopColor="#ffffff" stopOpacity="0.15" />
                    <Stop offset="1" stopColor="#ffffff" stopOpacity="0" />
                  </SvgGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#heroLeftFade)" />
              </Svg>
            </View>
          </View>

          {/* Left-Side Typography */}
          <View className="pr-4 max-w-[60%] justify-center z-10">
            <Text className="text-xl font-medium text-slate-400 tracking-tight">Hey There 👋</Text>
            <Text className="text-[32px] font-black text-slate-950 mt-1 leading-[38px] tracking-tight">
              Find Your{`\n`}Dream Home
            </Text>
            <Text className="text-xs font-normal text-slate-500 mt-2 leading-relaxed">
              Discover the best properties for rent across top locations.
            </Text>
          </View>
        </View>

        {/* Rounded Pill Search Input Bar */}
        {searchBox}

        {/* Category Horizontal Quick Filters */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mt-4">
          {categoryTiles.map(({ id, label, Icon }) => {
            const isSelected = selectedType === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setSelectedType(id)}
                activeOpacity={0.8}
                className={`min-w-[84px] px-3.5 h-16 mr-2 rounded-2xl items-center justify-center border ${
                  isSelected
                    ? 'bg-slate-950 border-slate-950'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <Icon size={19} color={isSelected ? '#ffffff' : '#111827'} />
                <Text
                  className={`text-[11px] mt-1 font-bold ${
                    isSelected ? 'text-white' : 'text-slate-700'
                  }`}
                >
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Recommended Properties (Top 10 by date added) */}
      <View className="mt-6">
        <View className="px-5 flex-row justify-between items-center mb-3">
          <Text className="text-lg font-bold text-slate-950">Recommended Properties</Text>
          {onSeeAll && (
            <TouchableOpacity onPress={onSeeAll} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Text className="text-sm font-semibold text-slate-600">See all</Text>
            </TouchableOpacity>
          )}
        </View>
        {recommendedProperties.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
            {recommendedProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                variant="grid"
                onPress={() => onSelectProperty(property)}
                isFavorite={favoriteIds.includes(property.id)}
                onFavoriteToggle={() => onToggleFavorite(property.id)}
              />
            ))}
          </ScrollView>
        ) : (
          <View className="mx-5 bg-slate-50 border border-slate-100 rounded-2xl p-5 items-center">
            <Text className="text-sm font-bold text-slate-900">
              No properties found in {activeCity}
            </Text>
            <TouchableOpacity
              onPress={() => handleSelectCity('All Cities')}
              activeOpacity={0.8}
              className="mt-3 bg-slate-950 px-4 py-2 rounded-full"
            >
              <Text className="text-xs font-bold text-white">Show All Cities</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Popular Locations (real location photos acting as filters) */}
      <View className="mt-6">
        <View className="px-5 flex-row justify-between items-center mb-3">
          <Text className="text-lg font-bold text-slate-950">Popular Locations</Text>
          <Sparkles size={17} color="#111827" />
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20 }}>
          {popularLocations.map(({ name, count }) => {
            const isSelected = activeCity.toLowerCase() === name.toLowerCase();
            return (
              <TouchableOpacity
                key={name}
                onPress={() => handleSelectCity(isSelected && name !== 'All Cities' ? 'All Cities' : name)}
                activeOpacity={0.85}
                className={`relative w-28 h-28 mr-2.5 overflow-hidden rounded-2xl bg-slate-200 ${
                  isSelected ? 'border-2 border-slate-950' : 'border border-slate-200/70'
                }`}
              >
                <Image
                  source={{ uri: getLocationPhoto(name) }}
                  className="w-full h-full"
                  resizeMode="cover"
                />
                <View className="absolute inset-x-0 bottom-0 px-2.5 py-2 bg-black/55">
                  <Text className="text-xs font-bold text-white" numberOfLines={1}>
                    {name}
                  </Text>
                  <Text className="text-[10px] text-white/80" numberOfLines={1}>
                    {count} {count === 1 ? 'listing' : 'listings'}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* All Properties Section */}
      <View className="mt-7 px-5">
        <View className="flex-row justify-between items-center mb-3">
          <Text className="text-lg font-bold text-slate-950">All Properties</Text>
          <Text className="text-xs font-semibold text-slate-500">
            {sortedVisibleProperties.length}{' '}
            {sortedVisibleProperties.length === 1 ? 'Property' : 'Properties'}
          </Text>
        </View>

        {sortedVisibleProperties.length > 0 ? (
          sortedVisibleProperties.map((property) => (
            <PropertyCard
              key={property.id}
              property={property}
              variant="list"
              onPress={() => onSelectProperty(property)}
              isFavorite={favoriteIds.includes(property.id)}
              onFavoriteToggle={() => onToggleFavorite(property.id)}
            />
          ))
        ) : (
          <View className="bg-slate-50 border border-slate-100 rounded-2xl p-6 items-center">
            <Text className="text-sm font-bold text-slate-900">
              No properties found in {activeCity}
            </Text>
            <TouchableOpacity
              onPress={resetAll}
              activeOpacity={0.8}
              className="mt-3 bg-slate-950 px-5 py-2.5 rounded-full"
            >
              <Text className="text-xs font-bold text-white">Reset Filters</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      <View className="h-8" />
    </ScrollView>
  );
};
