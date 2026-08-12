import { View, Text, Image, TouchableOpacity, Platform, Animated } from 'react-native'
import React, { useMemo, useRef } from 'react'
import tw from 'twrnc'
import { useNavigation } from '@react-navigation/native'
import Icon from 'react-native-vector-icons/Ionicons'
import MaterialIcon from 'react-native-vector-icons/MaterialCommunityIcons'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { toggleWishlist } from '../../redux/wishlistSlice'
import { formatImageUrl } from '../utils/config'
import { formatPrice } from '../utils/price'

interface ProductCardProps {
  product: {
    _id: string;
    name: string;
    price: number;
    discountPrice?: number;
    originalPrice?: number;
    description: string;
    imageUrl?: string;
    image?: string;
    images?: string[];
    rating?: number;
    reviewCount?: number;
    discount?: number;
    inStock?: boolean;
  }
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<AppDispatch>();
  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const scaleAnim = useRef(new Animated.Value(1)).current

  const productId = product._id || (product as any).id;
  const isWishlisted = wishlistItems.some(item =>
    (item.productId?._id === productId) || (item.productId === productId) || (item._id === productId)
  );

  const cardShadowStyle = useMemo(() => Platform.OS === 'android'
    ? { elevation: 4 }
    : { shadowColor: '#7C3AED', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.12, shadowRadius: 10 },
  []);

  const formatUrl = (url: any) => formatImageUrl(url);

  const getFirstImageUrl = () => {
    const rawImage = product.imageUrl || product.image || product.images;
    if (Array.isArray(rawImage) && rawImage.length > 0) return rawImage[0];
    return rawImage;
  };

  const getDiscountPercentage = () => {
    if (product.discount) return product.discount;
    if (product.originalPrice && product.price < product.originalPrice) {
      return Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100);
    }
    return 0;
  };

  const imageUrl = formatUrl(getFirstImageUrl());
  const discountPercent = getDiscountPercentage();
  const rating = product.rating;
  const reviewCount = product.reviewCount;
  const inStock = product.inStock !== false;

  const handlePress = () => {
    if (!productId) return;
    navigation.navigate('ProductDetails', { id: productId });
  };

  const handleWishlist = (e: any) => {
    e.stopPropagation();
    if (productId) dispatch(toggleWishlist(productId));
  };

  const handlePressIn = () => {
    Animated.spring(scaleAnim, { toValue: 0.96, friction: 8, tension: 100, useNativeDriver: true }).start()
  }

  const handlePressOut = () => {
    Animated.spring(scaleAnim, { toValue: 1, friction: 5, tension: 40, useNativeDriver: true }).start()
  }

  return (
    <Animated.View style={[{ transform: [{ scale: scaleAnim }] }, tw`flex-1 m-1.5`]}>
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      style={[
        tw`bg-white rounded-2xl overflow-hidden border border-slate-100`,
        cardShadowStyle,
      ]}
    >
      <View style={tw`relative bg-rose-50 overflow-hidden h-44`}>
        {imageUrl ? (
          <Image source={{ uri: imageUrl }} style={tw`w-full h-full`} resizeMode="cover" />
        ) : (
          <View style={tw`w-full h-full items-center justify-center bg-rose-100`}>
            <Icon name="image-outline" size={44} color="#C4B5FD" />
          </View>
        )}

        {discountPercent > 0 && (
          <View style={tw`absolute top-2.5 left-2.5 bg-rose-500 px-2 py-0.5 rounded-full shadow-sm`}>
            <Text style={tw`text-white text-[10px] font-bold`}>{discountPercent}% OFF</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={handleWishlist}
          style={tw`absolute top-2.5 right-2.5 bg-white/90 rounded-full p-2`}
        >
          <Icon
            name={isWishlisted ? 'heart' : 'heart-outline'}
            size={18}
            color={isWishlisted ? '#EF4444' : '#6B7280'}
          />
        </TouchableOpacity>

        {!inStock && (
          <View style={tw`absolute inset-0 bg-black/50 items-center justify-center`}>
            <Text style={tw`text-white font-black text-sm tracking-wider`}>OUT OF STOCK</Text>
          </View>
        )}
      </View>

      <View style={tw`p-3`}>
        <Text style={tw`text-gray-900 text-[13px] font-black leading-5 mb-1.5`} numberOfLines={2}>
          {product.name}
        </Text>

        {rating != null && (
          <View style={tw`flex-row items-center mb-2`}>
            <Icon name="star" size={12} color="#F59E0B" />
            <Text style={tw`text-gray-700 text-xs font-bold ml-1`}>{rating}</Text>
            {reviewCount != null && (
              <Text style={tw`text-gray-400 text-[10px] ml-1`}>({reviewCount.toLocaleString()})</Text>
            )}
          </View>
        )}

        <View style={tw`flex-row items-baseline gap-1.5 mb-3`}>
          <Text style={tw`text-rose-500 text-base font-extrabold`}>₹{formatPrice(product.discountPrice || product.price)}</Text>
          {product.discountPrice && product.discountPrice < product.price && (
            <Text style={tw`text-gray-400 text-xs font-semibold line-through`}>₹{formatPrice(product.price)}</Text>
          )}
        </View>

        <TouchableOpacity
          onPress={handlePress}
          disabled={!inStock}
          style={tw`${inStock ? 'bg-rose-500' : 'bg-gray-300'} py-2.5 rounded-xl items-center justify-center`}
        >
          <View style={tw`flex-row items-center gap-1.5`}>
            <MaterialIcon name="shopping-outline" size={15} color="white" />
            <Text style={tw`text-white font-black text-xs tracking-wide`}>
              {inStock ? 'View Details' : 'Out of Stock'}
            </Text>
          </View>
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
    </Animated.View>
  )
}

export default ProductCard
