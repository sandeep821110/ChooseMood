import { View, Text, TextInput, TouchableOpacity, FlatList, Image, ActivityIndicator } from 'react-native'
import React, { useState, useEffect, useRef, useCallback } from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import axios from 'axios'
import { API, formatImageUrl, formatPrice } from '../utils/config'

interface SearchBarProps {
  navigation: any;
}

interface Suggestion {
  productId?: string;
  _id?: string;
  name: string;
  category: string;
  price: number;
  discount?: number;
  discountPrice?: number;
  images?: string[];
  image?: string;
}

const SearchBar: React.FC<SearchBarProps> = ({ navigation }) => {
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<TextInput>(null);

  const fetchSuggestions = useCallback(async (q: string) => {
    if (q.trim().length < 2) {
      setSuggestions([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await axios.get(`${API.SEARCH}/autocomplete?q=${encodeURIComponent(q.trim())}`);
      if (data.success) {
        setSuggestions(data.data);
      }
    } catch {
      setSuggestions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleChange = (value: string) => {
    setQuery(value);
    setShowDropdown(true);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (value.trim().length >= 2) {
      debounceRef.current = setTimeout(() => fetchSuggestions(value), 300);
    } else {
      setSuggestions([]);
    }
  };

  const handleSubmit = () => {
    const q = query.trim();
    if (!q) return;
    setShowDropdown(false);
    setQuery('');
    inputRef.current?.blur();
    navigation.navigate('Categories', { search: q });
  };

  const handleSuggestionPress = (item: Suggestion) => {
    setShowDropdown(false);
    setQuery('');
    inputRef.current?.blur();
    navigation.navigate('ProductDetails', { id: item.productId || item._id });
  };

  const handleFocus = () => {
    if (query.trim().length >= 2 || suggestions.length > 0) {
      setShowDropdown(true);
    }
  };

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  const getPrice = (item: Suggestion) => {
    if (item.discount) return Math.round(Number(item.price) * (1 - item.discount / 100));
    return Math.round(Number(item.price) || 0);
  };

  const getImage = (item: Suggestion) => {
    const raw = item.images?.[0] || item.image || null;
    return raw ? formatImageUrl(raw) : null;
  };

  return (
    <View style={tw`relative z-50`}>
      <View style={tw`bg-white/95 rounded-xl flex-row items-center px-4 py-3 border border-white/60 shadow-sm shadow-pink-500/20`}>
        <Icon name="search-outline" size={18} color="#7C3AED" />
        <TextInput
          ref={inputRef}
          placeholder="Search products..."
          placeholderTextColor="#9CA3AF"
          style={tw`flex-1 ml-2 text-sm text-gray-900 font-medium`}
          value={query}
          onChangeText={handleChange}
          onSubmitEditing={handleSubmit}
          onFocus={handleFocus}
          returnKeyType="search"
          autoCorrect={false}
        />
        {loading && (
          <ActivityIndicator size="small" color="#6B7280" />
        )}
        {!loading && query.length > 0 && (
          <TouchableOpacity onPress={() => { setQuery(''); setSuggestions([]); setShowDropdown(false); }}>
            <Icon name="close-circle" size={18} color="#9CA3AF" />
          </TouchableOpacity>
        )}
      </View>

      {showDropdown && suggestions.length > 0 && (
        <View style={tw`absolute top-full left-0 right-0 mt-1 bg-white rounded-2xl border border-slate-100 shadow-2xl max-h-80 z-50 overflow-hidden`}>
          <FlatList
            data={suggestions}
            keyExtractor={(item, index) => item.productId || item._id || index.toString()}
            renderItem={({ item }) => {
              const img = getImage(item);
              return (
                <TouchableOpacity
                  onPress={() => handleSuggestionPress(item)}
                  style={tw`flex-row items-center px-4 py-3 border-b border-slate-100`}
                >
                  {img && (
                    <Image source={{ uri: img }} style={tw`w-10 h-10 rounded-xl bg-rose-50`} resizeMode="cover" />
                  )}
                  <View style={tw`flex-1 ml-3`}>
                    <Text style={tw`text-sm font-bold text-gray-900`} numberOfLines={1}>{item.name}</Text>
                    <Text style={tw`text-xs text-gray-500`}>{item.category}</Text>
                  </View>
                  <Text style={tw`text-sm font-extrabold text-rose-500 ml-2`}>₹{getPrice(item)}</Text>
                </TouchableOpacity>
              );
            }}
            style={tw`max-h-80`}
          />
          <TouchableOpacity
            onPress={handleSubmit}
            style={tw`px-4 py-3 border-t border-slate-100 bg-rose-50`}
          >
            <Text style={tw`text-center text-sm font-bold text-rose-700`}>
              See all results for "{query}"
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

export default SearchBar;
