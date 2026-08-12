import { View, Text, FlatList, TouchableOpacity, ScrollView, ActivityIndicator, Animated } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React, { useState, useEffect, useCallback, useRef } from 'react'
import { useRoute } from '@react-navigation/native'
import tw from 'twrnc'
import api from '../utils/api'
import axios from 'axios'
import ProductCard from '../product/ProductCard'
import Icon from 'react-native-vector-icons/Ionicons'
import { API } from '../utils/config'
import { SkeletonProductGrid, SkeletonCategorySidebar } from '../Skeleton'

const CATEGORIES = [
  { id: 'all', name: 'All', icon: 'grid-outline' },
  { id: 'electronics', name: 'Electronics', icon: 'tv-outline' },
  { id: 'fashion', name: 'Fashion', icon: 'shirt-outline' },
  { id: 'home', name: 'Home', icon: 'home-outline' },
  { id: 'beauty', name: 'Beauty', icon: 'rose-outline' },
];

const FASHION_SUB_MENU = [
  { id: 'men', name: 'Men', icon: 'male-outline' },
  { id: 'women', name: 'Women', icon: 'female-outline' },
  { id: 'kids', name: 'Kids', icon: 'happy-outline' },
  { id: 'footwear', name: 'Footwear', icon: 'walk-outline' },
];

const PRICE_RANGES = [
  { label: 'All', min: 0, max: Infinity },
  { label: 'Under ₹500', min: 0, max: 500 },
  { label: '₹500–₹1000', min: 500, max: 1000 },
  { label: '₹1000–₹2000', min: 1000, max: 2000 },
  { label: 'Over ₹2000', min: 2000, max: Infinity },
];

const CategoryScreen = () => {
  const route = useRoute<any>();
  const searchQueryFromNav = route.params?.search || '';
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<string | null>(null);
  const [selectedFashionGroup, setSelectedFashionGroup] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<'none' | 'low-high' | 'high-low'>('none');
  const [subCategories, setSubCategories] = useState<string[]>([]);
  const [priceRange, setPriceRange] = useState(0);
  const [showFilters, setShowFilters] = useState(false);
  const [activeSearch, setActiveSearch] = useState(searchQueryFromNav);

  const subMenuAnim = useRef(new Animated.Value(0)).current;
  const filterAnim = useRef(new Animated.Value(0)).current;

  const fetchProducts = useCallback(async () => {
    setError(null);
    try {
      setLoading(true);

      let productsData: any[] = [];

      if (activeSearch) {
        const params = new URLSearchParams();
        params.set('q', activeSearch);
        params.set('limit', '50');
        if (selectedCategory !== 'all') params.set('category', selectedCategory);
        if (selectedSubCategory) params.set('subCategory', selectedSubCategory);
        const { data } = await axios.get(`${API.SEARCH}?${params.toString()}`);
        productsData = data.success ? data.data : [];
        setSubCategories([]);
      } else {
        const API_URL = API.PRODUCTS;
        let url = API_URL;

        const params = [];
        if (selectedCategory !== 'all') params.push(`category=${selectedCategory}`);
        if (selectedSubCategory) params.push(`subCategory=${selectedSubCategory}`);
        if (selectedFashionGroup) params.push(`gender=${selectedFashionGroup}`);

        if (params.length > 0) url += `?${params.join('&')}`;

        const res = await api.get(url);
        productsData = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.products || []);

        if (selectedCategory !== 'all') {
           const uniqueSubs: string[] = Array.from(new Set(productsData.map((p: any) => p.subCategory).filter(Boolean))) as string[];
           setSubCategories(uniqueSubs);
        } else {
           setSubCategories([]);
        }
      }

      setProducts(productsData);

      const range = PRICE_RANGES[priceRange];
      let filtered = [...productsData];
      if (range && range.max !== Infinity) filtered = filtered.filter((p: any) => p.price >= range.min && p.price <= range.max);
      else if (range && range.min > 0) filtered = filtered.filter((p: any) => p.price >= range.min);

      if (sortBy === 'low-high') filtered = [...filtered].sort((a, b) => a.price - b.price);
      else if (sortBy === 'high-low') filtered = [...filtered].sort((a, b) => b.price - a.price);

      setProducts(filtered);
    } catch (err: any) {
      setError(err.message?.includes('Network') ? 'Network error — check your connection' : err.message || 'Failed to load products');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedSubCategory, selectedFashionGroup, sortBy, priceRange, activeSearch]);

  useEffect(() => {
    if (searchQueryFromNav) setActiveSearch(searchQueryFromNav);
  }, [searchQueryFromNav]);

  useEffect(() => { fetchProducts() }, [fetchProducts]);

  useEffect(() => {
    Animated.timing(subMenuAnim, {
      toValue: selectedCategory === 'fashion' ? 1 : 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
    if (selectedCategory !== 'fashion') setSelectedFashionGroup(null);
  }, [selectedCategory, subMenuAnim]);

  useEffect(() => {
    Animated.timing(filterAnim, {
      toValue: showFilters ? 1 : 0,
      duration: 250,
      useNativeDriver: false,
    }).start();
  }, [showFilters, filterAnim]);

  const toggleSort = () => {
    setSortBy(s => s === 'none' ? 'low-high' : s === 'low-high' ? 'high-low' : 'none');
  };

  const getSortLabel = () => {
    if (sortBy === 'low-high') return 'Price: Low';
    if (sortBy === 'high-low') return 'Price: High';
    return 'Sort';
  };

  const getSortIcon = () => {
    if (sortBy === 'low-high') return 'arrow-up-outline';
    if (sortBy === 'high-low') return 'arrow-down-outline';
    return 'funnel-outline';
  };

  const activeCat = CATEGORIES.find(c => c.id === selectedCategory);
  const activePrice = PRICE_RANGES[priceRange];
  const hasFilters = selectedSubCategory || selectedFashionGroup || priceRange > 0;

  const clearFilters = () => {
    setSelectedSubCategory(null);
    setSelectedFashionGroup(null);
    setPriceRange(0);
    setSortBy('none');
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      <View style={tw`flex-1 flex-row`}>
        {/* Sidebar */}
        <View style={tw`w-22 bg-gray-950 pt-5`}>
          <ScrollView showsVerticalScrollIndicator={false}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => { setSelectedCategory(cat.id); setSelectedSubCategory(null); setSelectedFashionGroup(null); }}
                style={tw`items-center mb-6 py-2`}
              >
                <View style={tw`w-13 h-13 rounded-2xl items-center justify-center mb-1.5 ${selectedCategory === cat.id ? 'bg-rose-500 shadow-lg' : 'bg-gray-900 border border-gray-800'}`}>
                  <Icon name={cat.icon} size={22} color={selectedCategory === cat.id ? 'white' : '#9CA3AF'} />
                </View>
                <Text style={tw`text-[9px] font-black ${selectedCategory === cat.id ? 'text-white' : 'text-gray-500'} uppercase tracking-tighter text-center px-1`}>
                  {cat.name}
                </Text>
                {selectedCategory === cat.id && (
                  <View style={tw`absolute right-0 top-1/2 -translate-y-3 w-1.5 h-6 bg-rose-500 rounded-l-full`} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Main Content */}
        <View style={tw`flex-1`}>
          {/* Header */}
          <View style={tw`px-4 pt-4 pb-2 flex-row items-center justify-between`}>
            <View>
              <Text style={tw`text-xl font-black text-gray-900`}>
                {activeSearch ? `Results for "${activeSearch}"` : 'Categories'}
              </Text>
              <Text style={tw`text-gray-400 text-[10px] font-medium mt-0.5`}>
                {activeSearch ? '' : `${activeCat?.name || 'All'} • `}{products.length} products
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => setShowFilters(!showFilters)}
              style={tw`flex-row items-center bg-gray-100 px-3 py-2 rounded-xl`}
            >
              <Icon name="options-outline" size={16} color={hasFilters ? '#7C3AED' : '#374151'} />
              <Text style={tw`ml-1.5 text-[11px] font-bold ${hasFilters ? 'text-rose-500' : 'text-gray-700'}`}>Filter</Text>
              {hasFilters && <View style={tw`w-2 h-2 rounded-full bg-rose-500 ml-1.5`} />}
            </TouchableOpacity>
          </View>

          {/* Price Filter Panel */}
          <Animated.View style={[
            { opacity: filterAnim, maxHeight: filterAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 80] }) },
            tw`overflow-hidden px-4`
          ]}>
            <Text style={tw`text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1.5`}>Price Range</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {PRICE_RANGES.map((r, i) => (
                <TouchableOpacity
                  key={r.label}
                  onPress={() => setPriceRange(i)}
                  style={tw`px-3.5 py-1.5 rounded-full mr-2 ${priceRange === i ? 'bg-rose-500' : 'bg-slate-100'}`}
                >
                  <Text style={tw`text-[11px] font-bold ${priceRange === i ? 'text-white' : 'text-gray-700'}`}>{r.label}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>

          {/* Fashion Sub Menu */}
          <Animated.View style={[
            { opacity: subMenuAnim, maxHeight: subMenuAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 70] }) },
            tw`overflow-hidden px-4`
          ]}>
            <Text style={tw`text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1.5`}>Gender</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {FASHION_SUB_MENU.map((sub) => (
                <TouchableOpacity
                  key={sub.id}
                  onPress={() => setSelectedFashionGroup(selectedFashionGroup === sub.id ? null : sub.id)}
                  style={tw`flex-row items-center mr-2 px-3.5 py-2 rounded-full border ${
                    selectedFashionGroup === sub.id ? 'border-rose-500 bg-rose-50' : 'border-slate-200 bg-white'
                  }`}
                >
                  <Icon name={sub.icon} size={13} color={selectedFashionGroup === sub.id ? '#7C3AED' : '#6B7280'} />
                  <Text style={tw`ml-1.5 text-[11px] font-bold ${selectedFashionGroup === sub.id ? 'text-rose-500' : 'text-gray-600'}`}>{sub.name}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>

          {/* Subcategory & Sort */}
          <View style={tw`px-4 py-2 flex-row items-center border-b border-gray-50`}>
            <View style={tw`flex-1 mr-3`}>
              {(subCategories.length > 0 || selectedSubCategory) && (
                <Text style={tw`text-[11px] font-black text-gray-500 uppercase tracking-wider mb-1`}>Subcategory</Text>
              )}
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                {(subCategories.length > 0 || selectedSubCategory) && (
                  <TouchableOpacity
                    onPress={() => { setSelectedSubCategory(null); setSelectedFashionGroup(null) }}
                    style={tw`px-3 py-1.5 rounded-full mr-2 ${!selectedSubCategory && !selectedFashionGroup ? 'bg-rose-100' : 'bg-slate-100'}`}
                  >
                    <Text style={tw`text-[11px] font-bold ${!selectedSubCategory && !selectedFashionGroup ? 'text-rose-500' : 'text-gray-600'}`}>All</Text>
                  </TouchableOpacity>
                )}
                {subCategories.map(sub => (
                  <TouchableOpacity
                    key={sub}
                    onPress={() => setSelectedSubCategory(sub)}
                    style={tw`px-3 py-1.5 rounded-full mr-2 ${selectedSubCategory === sub ? 'bg-rose-100' : 'bg-slate-100'}`}
                  >
                    <Text style={tw`text-[11px] font-bold ${selectedSubCategory === sub ? 'text-rose-500' : 'text-gray-600'}`}>{sub}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            <View style={tw`flex-row items-center gap-1.5`}>
              {hasFilters && (
                <TouchableOpacity onPress={clearFilters} style={tw`p-2 rounded-xl bg-gray-100`}>
                  <Icon name="close-outline" size={14} color="#6B7280" />
                </TouchableOpacity>
              )}
              <TouchableOpacity onPress={toggleSort} style={tw`flex-row items-center bg-gray-100 px-3 py-2 rounded-xl`}>
                <Icon name={getSortIcon()} size={14} color="#374151" />
                <Text style={tw`ml-1.5 text-[11px] font-bold text-gray-700`}>{getSortLabel()}</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Active Filter Chips */}
          {hasFilters && (
            <View style={tw`px-4 py-2 flex-row flex-wrap items-center gap-1.5`}>
              {priceRange > 0 && (
                <View style={tw`flex-row items-center bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200`}>
                  <Text style={tw`text-[10px] font-bold text-rose-500`}>{activePrice.label}</Text>
                  <TouchableOpacity onPress={() => setPriceRange(0)} style={tw`ml-1.5`}>
                    <Icon name="close-circle" size={13} color="#7C3AED" />
                  </TouchableOpacity>
                </View>
              )}
              {selectedSubCategory && (
                <View style={tw`flex-row items-center bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200`}>
                  <Text style={tw`text-[10px] font-bold text-rose-500`}>{selectedSubCategory}</Text>
                  <TouchableOpacity onPress={() => setSelectedSubCategory(null)} style={tw`ml-1.5`}>
                    <Icon name="close-circle" size={13} color="#7C3AED" />
                  </TouchableOpacity>
                </View>
              )}
              {selectedFashionGroup && (
                <View style={tw`flex-row items-center bg-rose-50 px-2.5 py-1 rounded-full border border-rose-200`}>
                  <Text style={tw`text-[10px] font-bold text-rose-500`}>{selectedFashionGroup}</Text>
                  <TouchableOpacity onPress={() => setSelectedFashionGroup(null)} style={tw`ml-1.5`}>
                    <Icon name="close-circle" size={13} color="#7C3AED" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}

          {/* Product Grid */}
          {loading ? (
            <View style={tw`flex-1 flex-row pt-4`}>
              <View style={tw`w-22`}>
                <SkeletonCategorySidebar />
              </View>
              <View style={tw`flex-1`}>
                <SkeletonProductGrid />
              </View>
            </View>
          ) : error ? (
            <View style={tw`flex-1 justify-center items-center px-6`}>
              <View style={tw`bg-red-50 w-16 h-16 rounded-2xl items-center justify-center mb-4`}>
                <Icon name="cloud-offline-outline" size={32} color="#EF4444" />
              </View>
              <Text style={tw`text-red-500 text-sm font-bold text-center mb-4`}>{error}</Text>
              <TouchableOpacity onPress={fetchProducts} style={tw`bg-rose-500 px-8 py-3 rounded-xl`}>
                <Text style={tw`text-white font-bold text-sm`}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={products}
              keyExtractor={(item) => item._id || item.id}
              numColumns={2}
              contentContainerStyle={tw`px-3 pb-24 pt-2`}
              renderItem={({ item }) => (
                <View style={tw`flex-1`}>
                  <ProductCard product={item} />
                </View>
              )}
              ListEmptyComponent={
                <View style={tw`flex-1 items-center justify-center mt-16`}>
                  <View style={tw`bg-rose-100 w-16 h-16 rounded-2xl items-center justify-center mb-3`}>
                    <Icon name="search-outline" size={32} color="#7C3AED" />
                  </View>
                  <Text style={tw`text-gray-400 text-sm font-bold`}>No products found</Text>
                </View>
              }
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
};

export default CategoryScreen;
