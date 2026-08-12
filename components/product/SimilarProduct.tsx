import { View, Text, FlatList, ActivityIndicator, TouchableOpacity, Dimensions } from 'react-native'
import React, { useEffect, useState } from 'react'
import tw from 'twrnc'
import { useNavigation } from '@react-navigation/native'
import api from '../utils/api'
import ProductCard from './ProductCard'
import { API } from '../utils/config'

const CARD_WIDTH = (Dimensions.get('window').width - 48) / 2

interface SimilarProductProps {
  categoryId: string;
  subCategoryId?: string;
  currentProductId: string;
}

const SimilarProduct: React.FC<SimilarProductProps> = ({ categoryId, subCategoryId, currentProductId }) => {
  const navigation = useNavigation<any>();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const fetchByUrl = async (url: string) => {
    const res = await api.get(url);
    const all = Array.isArray(res.data) ? res.data : (res.data?.data || res.data?.products || []);
    return all.filter((p: any) => (p._id || p.id) !== currentProductId).slice(0, 10);
  };

  useEffect(() => {
    const fetchSimilarProducts = async () => {
      setError(null);
      try {
        setLoading(true);
        const API_URL = API.PRODUCTS;
        let results = await fetchByUrl(`${API_URL}?category=${categoryId}${subCategoryId ? `&subCategory=${subCategoryId}` : ''}`);
        if (results.length === 0) {
          results = await fetchByUrl(`${API_URL}?limit=10`);
        }
        setProducts(results);
      } catch (err: any) {
        setError(err.message || 'Failed to load similar products');
        if (__DEV__) console.error('[SimilarProduct] Fetch Error:', err);
      } finally {
        setLoading(false);
      }
    };

    if (categoryId) {
      fetchSimilarProducts();
    }
  }, [categoryId, subCategoryId, currentProductId, retryCount]);

  if (loading) {
    return (
      <View style={tw`p-4 items-center`}>
        <ActivityIndicator color="#7C3AED" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={tw`p-6 items-center bg-red-50 rounded-2xl mx-4`}>
        <Text style={tw`text-red-500 text-xs font-bold text-center`}>{error}</Text>
        <TouchableOpacity
          onPress={() => setRetryCount(c => c + 1)}
          style={tw`mt-3 bg-rose-500 px-6 py-2 rounded-xl shadow-md shadow-rose-500/30`}
        >
          <Text style={tw`text-white font-bold text-xs`}>Retry</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (products.length === 0) return null;

  return (
    <View style={tw`mt-6 mb-8`}>
      <View style={tw`flex-row justify-between items-center px-4 mb-4`}>
        <Text style={tw`text-gray-900 text-xl font-black`}>Similar Products</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Categories', { category: categoryId })}>
          <Text style={tw`text-rose-500 font-bold text-xs`}>SEE ALL</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={products}
        horizontal
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item) => item._id || item.id}
        contentContainerStyle={tw`px-2`}
        renderItem={({ item }) => (
          <View style={[{ width: CARD_WIDTH, maxWidth: 200 }]}>
            <ProductCard product={item} />
          </View>
        )}
      />
    </View>
  );
};

export default SimilarProduct;
