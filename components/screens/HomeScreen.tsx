import { Text, View, ScrollView, TouchableOpacity, ActivityIndicator, FlatList } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React, { useState, useCallback } from 'react'
import storage from '../utils/storage'
import { useFocusEffect } from '@react-navigation/native'
import axios from 'axios'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import ProductCard from '../product/ProductCard'
import CarouselSlider from './CarouselSlider'
import SearchBar from '../search/SearchBar'
import { API } from '../utils/config'
import { SkeletonHomeScreen, SkeletonProductGrid } from '../Skeleton'

interface HomeScreenProps {
  navigation: any;
  onLogout: () => void;
}

const CATEGORIES = [
  { id: 'all', name: 'All', icon: 'grid-outline' },
  { id: 'electronics', name: 'Electronics', icon: 'tv-outline' },
  { id: 'fashion', name: 'Fashion', icon: 'shirt-outline' },
  { id: 'home', name: 'Home', icon: 'home-outline' },
  { id: 'beauty', name: 'Beauty', icon: 'rose-outline' },
]

const HomeScreen: React.FC<HomeScreenProps> = ({ navigation, onLogout }) => {
  const [user, setUser] = useState({ name: '', email: '', token: '', id: '' })
  const [loading, setLoading] = useState(true)
  const [products, setProducts] = useState<any[]>([])
  const [productsLoading, setProductsLoading] = useState(true)
  const [productsError, setProductsError] = useState<string | null>(null)
  const [selectedCategory, setSelectedCategory] = useState('all')

  const API_PRODUCTS_URL = API.PRODUCTS;

  const getUserInfo = useCallback(async () => {
    try {
      const name = await storage.getStringAsync('userName')
      const email = await storage.getStringAsync('userEmail')
      const token = await storage.getStringAsync('token')
      const userId = await storage.getStringAsync('userId')
      setUser({ name: name || '', email: email || '', token: token || '', id: userId || '' })
    } catch (err) {
      console.error('HomeScreen Error:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchProducts = useCallback(async () => {
    setProductsError(null)
    try {
      const res = await axios.get(API_PRODUCTS_URL)
      const data = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.products || [])
      setProducts(data.slice(0, 4))
    } catch (error: any) {
      const msg = error.message?.includes('Network') ? 'Network error — check your connection' : error.message
      setProductsError(msg || 'Failed to load products')
    } finally {
      setProductsLoading(false)
    }
  }, [API_PRODUCTS_URL])

  useFocusEffect(
    useCallback(() => {
      getUserInfo()
      fetchProducts()
    }, [getUserInfo, fetchProducts])
  )

  if (loading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
        <ScrollView style={tw`flex-1 bg-rose-50`} showsVerticalScrollIndicator={false}>
          <SkeletonHomeScreen />
        </ScrollView>
      </SafeAreaView>
    )
  }

  const isLoggedIn = !!user.token

  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      <ScrollView style={tw`flex-1 bg-rose-50`} showsVerticalScrollIndicator={false}>
        {/* Header with Gradient Effect */}
        <View style={tw`bg-rose-500 pb-8 rounded-b-[32px] shadow-lg`}>
          <View style={tw`px-5 pt-2 flex-row justify-between items-center`}>
            <View>
              <Text style={tw`text-[11px] text-rose-100 font-bold uppercase tracking-widest`}>Welcome back</Text>
              <Text style={tw`text-2xl font-black text-white mt-0.5`}>
                {isLoggedIn ? user.name : 'Guest User'}
              </Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('Profile')}
              style={tw`w-12 h-12 rounded-2xl bg-white/20 justify-center items-center border border-white/30`}
            >
              <Text style={tw`text-white text-xl font-black`}>
                {isLoggedIn ? user.name.charAt(0).toUpperCase() : '?'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Search Bar */}
          <View style={tw`mx-5 mt-5`}>
            <SearchBar navigation={navigation} />
          </View>

          {/* Category Pills */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={tw`mt-5 px-5`}>
            {CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                onPress={() => {
                  setSelectedCategory(cat.id)
                  navigation.navigate('Categories')
                }}
                style={tw`flex-row items-center mr-2.5 px-4 py-2.5 rounded-full shadow-sm ${
                  selectedCategory === cat.id ? 'bg-white' : 'bg-white/20'
                }`}
              >
                <Icon name={cat.icon} size={14} color={selectedCategory === cat.id ? '#7C3AED' : 'white'} />
                <Text style={tw`ml-1.5 text-[12px] font-bold ${selectedCategory === cat.id ? 'text-rose-500' : 'text-white'}`}>
                  {cat.name}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Carousel - visible to all users */}
        <View style={tw`px-5 -mt-4`}>
          <CarouselSlider />
        </View>

        {/* Login Prompt for Guests */}
        {!isLoggedIn ? (
          <View style={tw`mx-5 mt-4 p-6 bg-rose-50 rounded-3xl items-center border border-rose-100`}>
            <View style={tw`bg-rose-100 p-4 rounded-full mb-3`}>
              <Icon name="person-circle-outline" size={48} color="#7C3AED" />
            </View>
            <Text style={tw`text-lg font-black text-gray-900`}>Login Required</Text>
            <Text style={tw`text-gray-500 text-sm mt-1 text-center px-4`}>Sign in for personalized recommendations & faster checkout</Text>
            <TouchableOpacity style={tw`mt-5 bg-rose-500 px-10 py-3.5 rounded-2xl shadow-md shadow-rose-500/30`} onPress={() => navigation.navigate('Login')}>
              <Text style={tw`text-white font-black uppercase text-sm tracking-widest`}>Sign In Now</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Featured Products */}
        <View style={tw`px-5 pt-6 pb-8`}>
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <View>
              <Text style={tw`text-xl font-black text-gray-900`}>Featured Products</Text>
              <Text style={tw`text-gray-400 text-xs font-medium mt-0.5`}>Handpicked just for you</Text>
            </View>
            <TouchableOpacity
              onPress={() => navigation.navigate('Categories')}
              style={tw`bg-rose-100 px-4 py-2 rounded-xl border border-rose-200`}
            >
              <Text style={tw`text-rose-500 font-bold text-xs`}>See All</Text>
            </TouchableOpacity>
          </View>

          {productsLoading ? (
            <SkeletonProductGrid />
          ) : productsError ? (
            <View style={tw`bg-red-50 p-6 rounded-3xl items-center`}>
              <Icon name="cloud-offline-outline" size={40} color="#EF4444" />
              <Text style={tw`text-red-500 text-sm font-bold text-center mt-3 mb-4`}>{productsError}</Text>
              <TouchableOpacity onPress={() => { setProductsLoading(true); fetchProducts() }} style={tw`bg-rose-500 px-8 py-3 rounded-xl`}>
                <Text style={tw`text-white font-bold text-sm`}>Retry</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <FlatList
              data={products}
              renderItem={({ item }) => <ProductCard product={item} />}
              keyExtractor={(item) => item._id}
              numColumns={2}
              columnWrapperStyle={tw`justify-between`}
              scrollEnabled={false}
            />
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default HomeScreen
