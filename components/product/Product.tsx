import { View, Text, FlatList, ActivityIndicator, RefreshControl, TouchableOpacity } from 'react-native'
import React, { useEffect, useState, useCallback } from 'react'
import axios from 'axios'
import tw from 'twrnc'
import ProductCard from './ProductCard'
import { API } from '../utils/config'

const Product = () => {
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const API_BASE_URL = API.PRODUCTS;

  const fetchProducts = useCallback(async () => {
    setError(null)
    try {
      const res = await axios.get(API_BASE_URL)
      let data = Array.isArray(res.data) ? res.data : (res.data?.products || res.data?.data || [])
      setProducts(data)
    } catch (err: any) {
      setError(err.message?.includes('Network') ? 'Network error — check your connection' : err.message || 'Failed to load products')
      console.error('Fetch Products Error:', err.message)
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [API_BASE_URL])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const onRefresh = useCallback(() => {
    setRefreshing(true)
    fetchProducts()
  }, [fetchProducts])

  if (loading && !refreshing) {
    return (
      <View style={tw`flex-1 justify-center items-center bg-white`}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    )
  }

  if (error && products.length === 0) {
    return (
      <View style={tw`flex-1 justify-center items-center bg-white p-6`}>
        <Text style={tw`text-red-500 text-base font-bold text-center mb-4`}>{error}</Text>
        <TouchableOpacity onPress={() => { setLoading(true); setError(null); fetchProducts() }} style={tw`bg-rose-500 px-6 py-3 rounded-xl shadow-md shadow-rose-500/30`}>
          <Text style={tw`text-white font-bold`}>Retry</Text>
        </TouchableOpacity>
      </View>
    )
  }

  return (
    <View style={tw`flex-1 bg-gray-50`}>
      <FlatList
        data={products}
        keyExtractor={(item: any) => item._id}
        renderItem={({ item }) => <ProductCard product={item} />}
        contentContainerStyle={tw`p-4`}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#7C3AED']} />
        }
        ListEmptyComponent={
          <View style={tw`mt-20 items-center`}>
            <Text style={tw`text-gray-500 font-medium`}>No products found.</Text>
          </View>
        }
      />
    </View>
  )
}

export default Product
