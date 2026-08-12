import { Text, View, TouchableOpacity, ScrollView, ActivityIndicator, Image, FlatList, Alert, RefreshControl } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import React from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { fetchWishlist, removeFromWishlist } from '../../redux/wishlistSlice'
import { addToCart } from '../../redux/cartSlice'
import { formatImageUrl } from '../utils/config'

const WishlistScreen = () => {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<AppDispatch>();
  const { items: wishlist, loading } = useSelector((state: RootState) => state.wishlist);
  const [refreshing, setRefreshing] = React.useState(false);

  const formatUrl = (url: any) => formatImageUrl(url);

  const handleFetch = React.useCallback(async () => {
    dispatch(fetchWishlist());
  }, [dispatch]);

  useFocusEffect(
    React.useCallback(() => {
      handleFetch();
    }, [handleFetch])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchWishlist());
    setRefreshing(false);
  };

  const handleRemove = async (productId: string) => {
    try {
      await dispatch(removeFromWishlist(productId)).unwrap();
      Alert.alert('Success', 'Removed from wishlist');
    } catch (error: any) {
      Alert.alert('Error', error || 'Failed to remove item');
    }
  };

  const handleAddToCart = async (item: any) => {
    try {
      const id = item.productId || item._id;
      await dispatch(addToCart({ productId: id, quantity: 1 })).unwrap();
      Alert.alert('Success', 'Added to cart successfully!');
    } catch (error: any) {
      Alert.alert('Error', error || 'Failed to add to cart');
    }
  };

  const renderWishlistItem = ({ item }: { item: any }) => {
    // Based on your JSON, the items in the 'products' array have these fields:
    // productId, name, image, price, discount, discountPrice, _id
    const productId = item.productId || item._id;
    const productName = item.name || 'Premium Product';
    const productPrice = item.price || 0;
    const discountPrice = item.discountPrice;
    const rawImg = item.image || item.imageUrl;
    const imageUrl = formatUrl(Array.isArray(rawImg) ? rawImg[0] : rawImg);

    if (!productId) return null;

    return (
      <View style={tw`mx-6 mb-5`}>
        <TouchableOpacity
          activeOpacity={0.9}
          onPress={() => navigation.navigate('ProductDetails', { id: productId })}
          style={tw`bg-white rounded-[32px] overflow-hidden shadow-md border border-slate-100 flex-row p-4`}
        >
          {/* Product Image Section */}
          <View style={tw`w-28 h-28 bg-rose-50 rounded-[24px] items-center justify-center overflow-hidden border border-rose-100 relative`}>
            {imageUrl ? (
              <Image
                source={{ uri: imageUrl }}
                style={tw`w-full h-full`}
                resizeMode="contain"
              />
            ) : (
              <Icon name="image-outline" size={32} color="#C4B5FD" />
            )}

            {item.discount > 0 && (
              <View style={tw`absolute top-2 left-2 bg-rose-500 px-2 py-0.5 rounded-full shadow-sm`}>
                <Text style={tw`text-white text-[8px] font-bold uppercase`}>{item.discount}% OFF</Text>
              </View>
            )}
          </View>

          {/* Product Details Section */}
          <View style={tw`flex-1 ml-5 justify-between py-1`}>
            <View>
              <View style={tw`flex-row justify-between items-start`}>
                <Text style={tw`text-lg font-black text-gray-900 flex-1 mr-2`} numberOfLines={1}>
                  {productName}
                </Text>
                <TouchableOpacity
                  onPress={() => handleRemove(productId)}
                  style={tw`bg-red-50 p-2.5 rounded-xl`}
                >
                  <Icon name="heart" size={18} color="#EF4444" />
                </TouchableOpacity>
              </View>
              <Text style={tw`text-gray-400 text-[10px] font-bold uppercase tracking-widest mt-0.5`}>
                {item.category || 'Premium Collection'}
              </Text>
            </View>

            <View style={tw`flex-row justify-between items-end`}>
              <View>
                {discountPrice ? (
                  <>
                    <View style={tw`flex-row items-center mb-0.5`}>
                       <Text style={tw`text-gray-400 text-[10px] font-bold line-through mr-2`}>₹{productPrice}</Text>
                    </View>
                    <Text style={tw`text-rose-500 font-extrabold text-xl`}>₹{discountPrice}</Text>
                  </>
                ) : (
                  <>
                    <Text style={tw`text-gray-400 text-[10px] font-bold uppercase`}>Price</Text>
                    <Text style={tw`text-rose-500 font-extrabold text-xl`}>₹{productPrice}</Text>
                  </>
                )}
              </View>

              <View style={tw`flex-row items-center`}>
                <TouchableOpacity
                  onPress={() => handleAddToCart(item)}
                  style={tw`bg-gray-100 p-3 rounded-2xl mr-2`}
                >
                  <Icon name="cart-outline" size={18} color="#1F2937" />
                </TouchableOpacity>
                <TouchableOpacity
                   style={tw`bg-gray-900 px-5 py-3 rounded-2xl shadow-lg`}
                   onPress={() => navigation.navigate('ProductDetails', { id: productId })}
                >
                  <Text style={tw`text-white text-[11px] font-black uppercase tracking-widest`}>View</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </TouchableOpacity>
      </View>
    );
  };

  if (loading && !refreshing && wishlist.length === 0) {
    return (
      <View style={tw`flex-1 justify-center items-center bg-white`}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    )
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      {/* Gradient Header */}
      <View style={tw`bg-rose-500 pb-8 rounded-b-[32px] shadow-lg px-6 pt-4`}>
        <View style={tw`flex-row justify-between items-center`}>
          <View>
            <Text style={tw`text-2xl font-black text-white`}>Wishlist</Text>
            <Text style={tw`text-rose-100 text-xs font-bold mt-0.5`}>Your favorite items</Text>
          </View>
          <View style={tw`bg-white/20 px-3 py-1.5 rounded-2xl border border-white/20`}>
            <Text style={tw`text-white font-black text-xs uppercase tracking-widest`}>{wishlist.length} Items</Text>
          </View>
        </View>
      </View>

      {wishlist.length === 0 ? (
        <ScrollView
          contentContainerStyle={tw`flex-grow justify-center items-center p-6 bg-gray-50`}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <View style={tw`bg-rose-100 p-10 rounded-[50px] mb-8 shadow-sm items-center justify-center`}>
            <Icon name="heart-dislike-outline" size={100} color="#7C3AED" />
          </View>

          <Text style={tw`text-3xl font-black text-gray-900 text-center`}>Empty Wishlist</Text>
          <Text style={tw`text-gray-400 text-center mt-3 text-base px-10 leading-6 font-medium`}>
            Looks like you haven't added anything to your wishlist yet.
          </Text>

          <TouchableOpacity
            style={tw`mt-12 bg-rose-500 px-12 py-5 rounded-[25px] shadow-lg shadow-rose-500/30`}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={tw`text-white font-black text-lg uppercase tracking-widest`}>Shop Now</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <FlatList
          data={wishlist}
          renderItem={renderWishlistItem}
          keyExtractor={(item: any, index: number) => item._id || item.productId?._id || item.productId || `wishlist-${index}`}
          contentContainerStyle={tw`py-6 bg-rose-50`}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  )
}

export default WishlistScreen
