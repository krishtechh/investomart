import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  TextInput,
  ActivityIndicator,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Search, MapPin, Navigation, Check, X, Building2 } from 'lucide-react-native';
import { fetchCities } from '../../core/api/investormart';
import { detectCurrentCity } from '../../core/location/currentCity';

interface LocationPickerModalProps {
  visible: boolean;
  onClose: () => void;
  selectedCity: string;
  onSelectCity: (city: string) => void;
  cities?: string[];
}

export const LocationPickerModal: React.FC<LocationPickerModalProps> = ({
  visible,
  onClose,
  selectedCity,
  onSelectCity,
  cities: providedCities,
}) => {
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');
  const [dbCities, setDbCities] = useState<string[]>(providedCities || []);
  const [isLoadingCities, setIsLoadingCities] = useState(false);
  const [isLocating, setIsLocating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    if (providedCities && providedCities.length > 0) {
      setDbCities(providedCities);
    }
  }, [providedCities]);

  useEffect(() => {
    if (!visible || (providedCities && providedCities.length > 0)) {
      return;
    }

    let cancelled = false;
    setIsLoadingCities(true);
    void fetchCities()
      .then((list) => {
        if (!cancelled) {
          setDbCities(list);
        }
      })
      .catch(() => {
        // Keep existing list on temporary network failure
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoadingCities(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [visible, providedCities]);

  const allOptions = useMemo(() => {
    const withoutAll = dbCities.filter((city) => city.toLowerCase() !== 'all cities');
    return ['All Cities', ...withoutAll];
  }, [dbCities]);

  const filteredCities = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return allOptions;
    return allOptions.filter((city) => city.toLowerCase().includes(query));
  }, [allOptions, searchQuery]);

  const handleUseCurrentLocation = async () => {
    setIsLocating(true);
    setStatusMessage('Requesting location access...');

    const detected = await detectCurrentCity(dbCities);
    setIsLocating(false);

    if (detected) {
      setStatusMessage(`Located: ${detected}`);
      setTimeout(() => {
        onSelectCity(detected);
        setStatusMessage(null);
        onClose();
      }, 350);
    } else {
      setStatusMessage('Permission not granted — defaulting to All Cities');
      setTimeout(() => {
        onSelectCity('All Cities');
        setStatusMessage(null);
        onClose();
      }, 600);
    }
  };

  const topInset = Math.max(insets.top, Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 44);
  const bottomInset = Math.max(insets.bottom, 12);

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View
        className="flex-1 bg-white"
        style={{ paddingTop: topInset, paddingBottom: bottomInset }}
      >
        {/* Modal Top Header */}
        <View className="flex-row items-center justify-between px-5 py-3 border-b border-slate-100">
          <View className="flex-row items-center">
            <Building2 size={20} color="#0f172a" />
            <Text className="text-base font-bold text-slate-900 ml-2">Select Location</Text>
          </View>

          <TouchableOpacity
            onPress={onClose}
            activeOpacity={0.7}
            className="w-9 h-9 rounded-full bg-slate-100 items-center justify-center"
          >
            <X size={18} color="#0f172a" />
          </TouchableOpacity>
        </View>

        {/* Content Container */}
        <View className="flex-1 px-5 pt-4">
          {/* Search Input Bar */}
          <View className="flex-row items-center bg-slate-100/80 border border-slate-200/60 rounded-2xl px-4 py-3 mb-4">
            <Search size={18} color="#64748b" />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search city..."
              placeholderTextColor="#94a3b8"
              className="flex-1 text-sm font-medium text-slate-900 ml-2.5 p-0"
            />
            {!!searchQuery && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <X size={16} color="#64748b" />
              </TouchableOpacity>
            )}
          </View>

          {/* Use Current Location Button */}
          <TouchableOpacity
            onPress={() => {
              void handleUseCurrentLocation();
            }}
            disabled={isLocating}
            activeOpacity={0.8}
            className="flex-row items-center bg-blue-50 border border-blue-100 p-3.5 rounded-2xl mb-4 shadow-2xs"
          >
            <View className="w-9 h-9 rounded-full bg-blue-600 items-center justify-center">
              {isLocating ? (
                <ActivityIndicator size="small" color="#ffffff" />
              ) : (
                <Navigation size={18} color="#ffffff" />
              )}
            </View>
            <View className="ml-3 flex-1">
              <Text className="text-sm font-bold text-blue-900">Use Current Location</Text>
              <Text className="text-xs text-blue-600 mt-0.5">
                {statusMessage || 'Detect city using GPS permissions'}
              </Text>
            </View>
          </TouchableOpacity>

          <Text className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1 px-1">
            Available Cities ({filteredCities.length})
          </Text>

          {/* Scrollable City List (flat rows separated by hairline stroke lines) */}
          {isLoadingCities && dbCities.length === 0 ? (
            <View className="py-12 items-center">
              <ActivityIndicator size="small" color="#0f172a" />
              <Text className="text-xs text-slate-500 mt-2">Loading cities...</Text>
            </View>
          ) : (
            <ScrollView showsVerticalScrollIndicator={false} className="flex-1">
              {filteredCities.map((city, index) => {
                const isSelected = selectedCity.toLowerCase() === city.toLowerCase();
                const isLast = index === filteredCities.length - 1;
                return (
                  <TouchableOpacity
                    key={city}
                    onPress={() => {
                      onSelectCity(city);
                      onClose();
                    }}
                    activeOpacity={0.6}
                    className={`flex-row items-center justify-between py-3.5 px-1 ${
                      isLast ? '' : 'border-b border-slate-200'
                    }`}
                  >
                    <View className="flex-row items-center flex-1">
                      <MapPin
                        size={17}
                        color={isSelected ? '#059669' : '#64748b'}
                      />
                      <Text
                        className={`text-sm ml-3 ${
                          isSelected ? 'font-bold text-emerald-700' : 'font-medium text-slate-800'
                        }`}
                      >
                        {city}
                      </Text>
                    </View>

                    {isSelected && <Check size={18} color="#059669" />}
                  </TouchableOpacity>
                );
              })}

              {filteredCities.length === 0 && (
                <View className="items-center py-10">
                  <MapPin size={32} color="#94a3b8" />
                  <Text className="text-sm font-semibold text-slate-700 mt-2">No cities found</Text>
                  <Text className="text-xs text-slate-500 mt-1">Try searching for another city name</Text>
                </View>
              )}
            </ScrollView>
          )}
        </View>
      </View>
    </Modal>
  );
};
