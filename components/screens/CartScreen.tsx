import { Text, View, SafeAreaView, TouchableOpacity, ScrollView, ActivityIndicator, Image, FlatList, Alert, RefreshControl } from 'react-native'
import React, { useCallback } from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { fetchCart, removeFromCart, updateCartQuantity } from '../../redux/cartSlice'
import { formatImageUrl } from '../utils/config'
import { formatPrice } from '../utils/price'
import Skeleton, { SkeletonCartItem } from '../Skeleton'
import Header from '../Header'

const CartScreen = () => {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<AppDispatch>();
  const { items: cartItems, loading, error } = useSelector((state: RootState) => state.cart);
  const [refreshing, setRefreshing] = React.useState(false);

  // Fetch on mount
  React.useEffect(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  const formatUrl = (url: any) => formatImageUrl(url);

  const handleFetch = useCallback(() => {
    dispatch(fetchCart());
  }, [dispatch]);

  useFocusEffect(
    useCallback(() => {
      handleFetch();
    }, [handleFetch])
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await dispatch(fetchCart());
    setRefreshing(false);
  };

  const handleRemove = async (cartItem: any) => {
    try {
      const cartItemId = cartItem._id;
      const productId = typeof cartItem.productId === 'object' ? (cartItem.productId._id || cartItem.productId.id) : cartItem.productId;
      await dispatch(removeFromCart({ id: cartItemId, productId })).unwrap();
      dispatch(fetchCart());
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err?.message || 'Failed to remove item');
      Alert.alert('Error', errorMessage);
    }
  };

  const handleUpdateQuantity = async (cartItemId: string, newQty: number) => {
    if (newQty < 1) return;
    try {
      // Find the item to get the productId
      const item = cartItems.find(i => i._id === cartItemId);
      const productId = item?.productId?._id || item?.productId;

      await dispatch(updateCartQuantity({
        cartItemId: cartItemId,
        productId: productId,
        quantity: newQty
      })).unwrap();
      dispatch(fetchCart());
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err?.message || 'Failed to update quantity');
      Alert.alert('Error', errorMessage);
    }
  };

  const getDiscountedPrice = (product: any, fallbackPrice = 0) => {
    if (!product || typeof product !== 'object') return fallbackPrice;
    const price = product.price || 0;
    const discount = product.discount || 0;
    return discount > 0 ? Math.round(price * (1 - discount / 100)) : price;
  };

  const calculateSubtotal = () => {
    return Math.round(cartItems.reduce((total, item) => {
      const product = item?.productId || {};
      const fallbackPrice = item?.price || 0;
      const finalPrice = getDiscountedPrice(product, fallbackPrice);
      const quantity = item?.quantity || 0;
      return total + (finalPrice * quantity);
    }, 0));
  };

  const subtotal = calculateSubtotal();
  const shipping = 0;
  const total = subtotal + shipping;

  const renderCartItem = ({ item }: { item: any }) => {
    const product = item?.productId;
    if (!product) {
      return (
        <View style={tw`bg-white rounded-[32px] mb-4 overflow-hidden shadow-sm border border-red-200 mx-6 p-4`}>
          <View style={tw`bg-red-50 p-4 rounded-lg items-center`}>
            <Icon name="alert-circle-outline" size={24} color="#EF4444" />
            <Text style={tw`text-red-600 font-bold mt-2 text-center`}>Product data not available</Text>
            <Text style={tw`text-red-500 text-xs mt-1 text-center`}>Item ID: {item._id || 'Unknown'}</Text>
          </View>
        </View>
      );
    }
    
    // Robust ID extraction - ensure it's always a string
    const rawProductId = typeof product === 'object' ? (product._id || product.id) : item.productId;
    const productId = typeof rawProductId === 'string' ? rawProductId : String(rawProductId);

    if (!productId || productId === 'undefined') {
      return null;
    }

    const productName = product?.name || item.name || 'Product';
    const productPrice = getDiscountedPrice(product, item.price || 0);
    const rawImg = product?.imageUrl || product?.image || item.image || item.imageUrl;
    const imageUrl = formatUrl(Array.isArray(rawImg) ? rawImg[0] : rawImg);

    const itemTotal = Math.round(productPrice * item.quantity);

    return (
      <View style={tw`bg-white rounded-3xl mb-3 mx-4 overflow-hidden border border-slate-100 shadow-sm`}>
        <View style={tw`flex-row p-3.5`}>
          {/* Image */}
          <View style={tw`w-24 h-24 bg-rose-50 rounded-2xl overflow-hidden`}>
            {imageUrl ? (
              <Image source={{ uri: imageUrl }} style={tw`w-full h-full`} resizeMode="cover" />
            ) : (
              <View style={tw`w-full h-full items-center justify-center bg-rose-100`}>
                <Icon name="image-outline" size={28} color="#C4B5FD" />
              </View>
            )}
          </View>

          {/* Info */}
          <View style={tw`flex-1 ml-3.5 justify-between`}>
            <View>
              <Text style={tw`text-gray-900 text-sm font-black leading-5`} numberOfLines={1}>
                {productName}
              </Text>
              <View style={tw`flex-row items-center gap-2 mt-1`}>
                {item.size && (
                  <View style={tw`bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200`}>
                    <Text style={tw`text-rose-700 text-[10px] font-black uppercase`}>Size: {item.size}</Text>
                  </View>
                )}
                {product.category && (
                  <Text style={tw`text-gray-400 text-[10px] font-bold uppercase bg-gray-50 px-2 py-0.5 rounded-md`}>
                    {product.category}
                  </Text>
                )}
              </View>
            </View>

            <View style={tw`flex-row justify-between items-end`}>
              <View>
                <Text style={tw`text-rose-500 text-base font-extrabold`}>₹{formatPrice(productPrice)}</Text>
                <Text style={tw`text-gray-400 text-[10px] font-medium`}>per item</Text>
              </View>
              <Text style={tw`text-gray-900 text-base font-black`}>₹{itemTotal}</Text>
            </View>
          </View>
        </View>

        {/* Separator */}
        <View style={tw`h-px bg-gray-50 mx-3.5`} />

        {/* Bottom Controls */}
        <View style={tw`flex-row justify-between items-center px-3.5 py-3`}>
          <View style={tw`flex-row items-center bg-gray-100 rounded-xl`}>
            <TouchableOpacity
              onPress={() => handleUpdateQuantity(item._id, item.quantity - 1)}
              style={tw`w-9 h-9 items-center justify-center`}
            >
              <Icon name="remove" size={16} color="#374151" />
            </TouchableOpacity>
            <Text style={tw`w-9 text-center font-black text-gray-900 text-sm`}>{item.quantity}</Text>
            <TouchableOpacity
              onPress={() => handleUpdateQuantity(item._id, item.quantity + 1)}
              style={tw`w-9 h-9 items-center justify-center`}
            >
              <Icon name="add" size={16} color="#374151" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => handleRemove(item)}
            style={tw`flex-row items-center gap-1.5 px-3 py-2 rounded-xl bg-red-50`}
          >
            <Icon name="trash-outline" size={15} color="#EF4444" />
            <Text style={tw`text-red-600 text-xs font-bold`}>Remove</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  if (loading && !refreshing && cartItems.length === 0) {
    return (
      <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
        <Header title="My Cart" subtitle="Loading..." style={{ paddingTop: 40, paddingBottom: 28 }} />
        <View style={tw`flex-1 pt-4`}>
          <SkeletonCartItem />
          <SkeletonCartItem />
          <SkeletonCartItem />
        </View>
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView style={tw`flex-1 bg-white`}>
      <Header
        title="My Cart"
        subtitle={`${cartItems.length} ${cartItems.length === 1 ? 'item' : 'items'}`}
        style={{ paddingTop: 40, paddingBottom: 28 }}
        rightElement={
          <TouchableOpacity
            onPress={() => navigation.navigate('Home')}
            style={tw`bg-rose-100 w-10 h-10 rounded-xl items-center justify-center border border-rose-200`}
          >
            <Icon name="add" size={22} color="#6D28D9" />
          </TouchableOpacity>
        }
      />

      {error && cartItems.length === 0 ? (
        <ScrollView
            contentContainerStyle={tw`flex-grow justify-center items-center p-6 bg-gray-50`}
            refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          >
            <View style={tw`bg-red-50 p-10 rounded-[50px] mb-8 shadow-sm items-center justify-center`}>
              <Icon name="cloud-offline-outline" size={100} color="#EF4444" />
            </View>
            <Text style={tw`text-2xl font-black text-gray-900 text-center`}>Connection Error</Text>
            <Text style={tw`text-gray-500 text-center mt-3 text-base px-6 leading-6 font-medium`}>{error}</Text>
            <Text style={tw`text-gray-400 text-center mt-4 text-xs px-8 font-medium`}>Make sure your API endpoint is running</Text>
            <TouchableOpacity style={tw`mt-8 bg-rose-500 px-10 py-4 rounded-[20px] shadow-lg shadow-rose-500/30`} onPress={onRefresh}>
              <Text style={tw`text-white font-black text-base uppercase tracking-widest`}>Try Again</Text>
            </TouchableOpacity>
          </ScrollView>
      ) : loading && cartItems.length === 0 ? (
        <View style={tw`flex-1 justify-center items-center bg-white`}>
          <ActivityIndicator size="large" color="#7C3AED" />
          <Text style={tw`mt-4 text-gray-500 font-medium`}>Loading your cart...</Text>
        </View>
      ) : cartItems.length === 0 ? (
        <ScrollView
          contentContainerStyle={tw`flex-grow justify-center items-center px-6`}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <View style={tw`bg-rose-100 w-24 h-24 rounded-3xl items-center justify-center mb-6`}>
            <Icon name="cart-outline" size={52} color="#7C3AED" />
          </View>
          <Text style={tw`text-2xl font-black text-gray-900 text-center`}>Your cart is empty</Text>
          <Text style={tw`text-gray-400 text-center mt-2 text-sm px-8 leading-6`}>
            Looks like you haven't added anything yet. Start exploring!
          </Text>
          <TouchableOpacity
            style={tw`mt-8 bg-rose-500 px-10 py-4 rounded-2xl shadow-lg shadow-rose-500/30`}
            onPress={() => navigation.navigate('Home')}
          >
            <Text style={tw`text-white font-black text-base`}>Start Shopping</Text>
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <>
          <View style={tw`flex-1 bg-gray-50`}>
            <FlatList
              data={cartItems || []}
              renderItem={renderCartItem}
              keyExtractor={(item, index) => item._id || item.productId?._id || `cart-${index}`}
              contentContainerStyle={tw`py-6 pb-4`}
              refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
              showsVerticalScrollIndicator={false}
              scrollEnabled={true}
              nestedScrollEnabled={true}
            />
          </View>

          {/* Sticky Bottom Checkout Bar */}
          <View style={tw`bg-white border-t border-slate-100 px-5 pb-6 pt-4`}>
            <View style={tw`flex-row justify-between items-center mb-3`}>
              <View>
                <Text style={tw`text-gray-400 text-xs font-medium`}>Total</Text>
                <Text style={tw`text-rose-500 text-2xl font-extrabold`}>₹{total}</Text>
              </View>
              <TouchableOpacity
                style={tw`bg-rose-500 py-3.5 px-8 rounded-2xl flex-row items-center shadow-lg shadow-rose-500/30`}
                onPress={() => navigation.navigate('CheckOut')}
              >
                <Text style={tw`text-white text-base font-black uppercase tracking-wider mr-2`}>Checkout</Text>
                <Icon name="arrow-forward" size={18} color="white" />
              </TouchableOpacity>
            </View>
            {shipping === 0 && (
              <Text style={tw`text-green-600 text-xs font-bold`}>
                <Icon name="checkmark-circle" size={12} color="#059669" /> Free shipping applied
              </Text>
            )}
          </View>
        </>
      )}
    </SafeAreaView>
  )
}

export default CartScreen
