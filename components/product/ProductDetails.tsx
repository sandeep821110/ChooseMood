import { View, Text, Image, ScrollView, TouchableOpacity, ActivityIndicator, SafeAreaView, Dimensions, FlatList, Share, TextInput, Alert } from 'react-native'
import React, { useEffect, useState, useRef, useCallback } from 'react'
import { useRoute, useNavigation } from '@react-navigation/native'
import api from '../utils/api'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useDispatch, useSelector } from 'react-redux'
import { AppDispatch, RootState } from '../../redux/store'
import { addToCart } from '../../redux/cartSlice'
import { toggleWishlist as toggleWishlistAction } from '../../redux/wishlistSlice'
import SimilarProduct from './SimilarProduct'
import ReviewsSection from './ReviewsSection'
import { API, formatImageUrl } from '../utils/config'
import { formatPrice } from '../utils/price'

const { width } = Dimensions.get('window');

const ProductDetails = () => {
  const route = useRoute<any>();
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<AppDispatch>();
  const { id } = route.params || {};

  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const cartLoading = useSelector((state: RootState) => state.cart.loading);
  const isLoggedIn = useSelector((state: RootState) => state.auth.isAuthenticated);

  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [quantity, setQuantity] = useState(1);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [pincode, setPincode] = useState('');
  const [pincodeStatus, setPincodeStatus] = useState<null | 'available' | 'unavailable' | 'loading'>(null);
  const [deliveryData, setDeliveryData] = useState<any>(null);
  const flatListRef = useRef<FlatList>(null);

  const isWishlisted = wishlistItems.some(item =>
    (item.productId?._id === id) || (item.productId === id) || (item._id === id)
  );
  const canPurchase = pincodeStatus === 'available' && !cartLoading;

  const checkPincode = async (manualPincode?: string) => {
    const codeToVerify = manualPincode || pincode;
    if (codeToVerify.length !== 6) return;

    setPincodeStatus('loading');
    try {
      const PINCODE_URL = `${API.PINCODE}/${codeToVerify}`;
      const res = await api.get(PINCODE_URL);
      if (res.data) {
        setDeliveryData(res.data);
        setPincodeStatus('available');
      }
    } catch {
      setPincodeStatus('unavailable');
      setDeliveryData(null);
    }
  };

  const onShare = async () => {
    try {
      await Share.share({
        message: `Check out this ${product.name} on our app! It's only ₹${product.price}.`,
        url: 'https://ourapp.com/product/' + id,
      });
    } catch (_err: any) {
      console.error(_err.message);
    }
  };

  const handleToggleWishlist = () => {
    if (id) {
      dispatch(toggleWishlistAction(id));
    }
  };

  const handleAddToCart = async () => {
    if (!id || pincodeStatus !== 'available') return;
    try {
      await dispatch(addToCart({
        productId: id,
        quantity,
        size: selectedSize
      })).unwrap();
    } catch (err: any) {
      const errorMessage = typeof err === 'string' ? err : (err?.message || 'Failed to add to cart');
      Alert.alert('Error', errorMessage);
    }
  };

  const formatUrl = (url: any) => formatImageUrl(url);

  const fetchProductDetails = useCallback(async () => {
    if (!id) return;
    setError(null);
    setLoading(true);
    try {
      const PRODUCT_API_URL = `${API.PRODUCTS}/${id}`;

      const res = await api.get(PRODUCT_API_URL);
      setProduct(res.data?.data || res.data);
    } catch (_err: any) {
      const errorMessage = typeof _err === 'string' ? _err : (_err?.message || 'Failed to load product');
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchProductDetails();
  }, [id, fetchProductDetails]);

  // Auto-scroll logic
  useEffect(() => {
    if (product) {
      const images = Array.isArray(product.imageUrl || product.image || product.images)
        ? (product.imageUrl || product.image || product.images)
        : [product.imageUrl || product.image || product.images].filter(Boolean);

      if (images.length > 1) {
        const interval = setInterval(() => {
          setActiveImageIndex((prevIndex) => {
            const nextIndex = (prevIndex + 1) % images.length;
            flatListRef.current?.scrollToIndex({ index: nextIndex, animated: true });
            return nextIndex;
          });
        }, 3000);
        return () => clearInterval(interval);
      }
    }
  }, [product]);

  if (loading) {
    return (
      <View style={tw`flex-1 justify-center items-center bg-white`}>
        <ActivityIndicator size="large" color="#7C3AED" />
      </View>
    );
  }

  if (error) {
    return (
      <View style={tw`flex-1 justify-center items-center bg-white p-6`}>
        <Text style={tw`text-red-500 text-lg font-bold text-center mb-4`}>{error}</Text>
        <TouchableOpacity onPress={() => { setLoading(true); fetchProductDetails() }} style={tw`bg-rose-500 px-6 py-3 rounded-xl mb-3`}>
          <Text style={tw`text-white font-bold`}>Retry</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => navigation.goBack()} style={tw`px-6 py-2`}>
          <Text style={tw`text-gray-500 font-bold`}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!product) {
    return (
      <View style={tw`flex-1 justify-center items-center bg-white p-6`}>
        <Text style={tw`text-gray-500 text-lg text-center`}>Product not found.</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={tw`mt-4 bg-rose-500 px-6 py-2 rounded-xl`}
        >
          <Text style={tw`text-white font-bold`}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const images = Array.isArray(product.imageUrl || product.image || product.images)
    ? (product.imageUrl || product.image || product.images)
    : [product.imageUrl || product.image || product.images].filter(Boolean);

  const sizes = Array.isArray(product.sizes)
    ? product.sizes
    : Array.isArray(product.size)
      ? product.size.map((s: any) => typeof s === 'string' ? s : s.size)
      : ['S', 'M', 'L', 'XL'];

  const sizesData = Array.isArray(product.size) ? product.size : [];
  const getSizeQuantity = (sizeName: string) => {
    const found = sizesData.find((s: any) => (typeof s === 'string' ? s : s.size) === sizeName);
    return found && typeof found === 'object' ? found.quantity : null;
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-white`}>
      {/* Custom Header */}
      <View style={tw`px-4 py-2 flex-row justify-between items-center z-50 absolute top-12 left-0 right-0`}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={tw`bg-white/80 p-3 rounded-2xl shadow-sm`}
        >
          <Icon name="chevron-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <View style={tw`flex-row`}>
          <TouchableOpacity
            onPress={onShare}
            style={tw`bg-white/80 p-3 rounded-2xl shadow-sm mr-2`}
          >
            <Icon name="share-outline" size={24} color="#1F2937" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleToggleWishlist}
            style={tw`bg-white/80 p-3 rounded-2xl shadow-sm`}
          >
            <Icon
              name={isWishlisted ? "heart" : "heart-outline"}
              size={24}
              color={isWishlisted ? "#EF4444" : "#1F2937"}
            />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={tw`pb-32`}>
        {/* Product Image Slider */}
        <View style={tw`w-full h-100 bg-gray-50`}>
          <FlatList
            ref={flatListRef}
            data={images}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={(e) => {
              const index = Math.round(e.nativeEvent.contentOffset.x / width);
              setActiveImageIndex(index);
            }}
            keyExtractor={(_, index) => index.toString()}
            renderItem={({ item }) => (
              <View style={{ width, height: 400, padding: 20, justifyContent: 'center', alignItems: 'center' }}>
                <Image
                  source={{ uri: formatUrl(item) }}
                  style={tw`w-full h-full`}
                  resizeMode="contain"
                />
              </View>
            )}
          />
          {/* Pagination Indicators */}
          {images.length > 1 && (
            <View style={tw`flex-row justify-center absolute bottom-6 w-full`}>
              {images.map((_: any, index: number) => (
                <View
                  key={index}
                  style={tw`h-1.5 rounded-full mx-1 ${
                    activeImageIndex === index ? 'w-6 bg-rose-500' : 'w-2 bg-rose-200'
                  }`}
                />
              ))}
            </View>
          )}
        </View>

        {/* Product Info */}
        <View style={tw`p-6 -mt-6 bg-white rounded-t-[40px] shadow-sm`}>
          <View style={tw`flex-row justify-between items-start`}>
            <View style={tw`flex-1 mr-4`}>
              <Text style={tw`text-3xl font-black text-gray-900`}>{product.name}</Text>
              <Text style={tw`text-gray-400 font-bold mt-1 uppercase tracking-widest text-xs`}>
                {product.category || 'Premium Collection'}
              </Text>
            </View>
            <View style={tw`items-end`}>
              <Text style={tw`text-3xl font-extrabold text-rose-500`}>₹{formatPrice(product.discountPrice || product.price)}</Text>
              {product.discountPrice && product.discountPrice < product.price && (
                <Text style={tw`text-gray-400 text-lg font-semibold line-through mt-1`}>₹{formatPrice(product.price)}</Text>
              )}
              <View style={tw`flex-row items-center mt-1 bg-yellow-100 px-2 py-0.5 rounded-lg`}>
                <Icon name="star" size={14} color="#FBBF24" />
                <Text style={tw`ml-1 font-bold text-yellow-700 text-xs`}>{product.rating || 4.8}</Text>
              </View>
            </View>
          </View>

          {/* Size Selection */}
          <View style={tw`mt-8`}>
            <Text style={tw`text-lg font-black text-gray-900 mb-3`}>Select Size</Text>
            <View style={tw`flex-row flex-wrap gap-3`}>
              {sizes.map((size: string) => {
                const qty = getSizeQuantity(size);
                const outOfStock = qty !== null && qty <= 0;
                return (
                  <TouchableOpacity
                    key={size}
                    disabled={outOfStock}
                    onPress={() => setSelectedSize(size)}
                    style={tw`w-16 rounded-2xl items-center justify-center py-2 border-2 ${
                      outOfStock ? 'border-slate-100 bg-slate-50 opacity-50' :
                      selectedSize === size ? 'bg-rose-500 border-rose-500' : 'bg-white border-slate-200'
                    }`}
                  >
                    <Text style={tw`text-lg font-black ${outOfStock ? 'text-gray-300' : selectedSize === size ? 'text-white' : 'text-gray-900'}`}>
                      {size}
                    </Text>
                    {qty !== null && (
                      <Text style={tw`text-[9px] font-bold mt-0.5 ${outOfStock ? 'text-red-300' : selectedSize === size ? 'text-rose-100' : 'text-gray-400'}`}>
                        {outOfStock ? 'Out of Stock' : `${qty}`}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* Pincode Check Widget */}
          <View style={tw`mt-8 bg-rose-50 p-5 rounded-[30px] border border-rose-100`}>
            <View style={tw`flex-row justify-between items-center mb-4`}>
              <View style={tw`flex-row items-center`}>
                <Icon name="location-outline" size={20} color="#7C3AED" />
                <Text style={tw`ml-2 text-base font-black text-gray-900`}>Delivery Options</Text>
              </View>
              {pincodeStatus === 'available' && (
                <View style={tw`bg-green-100 px-3 py-1 rounded-full flex-row items-center`}>
                  <View style={tw`w-1.5 h-1.5 bg-green-500 rounded-full mr-2`} />
                  <Text style={tw`text-green-700 text-[10px] font-black uppercase`}>Serviceable</Text>
                </View>
              )}
            </View>

            <View style={tw`flex-row gap-2`}>
              <View style={tw`flex-1 relative`}>
                <TextInput
                  style={tw`bg-white border-2 ${pincodeStatus === 'unavailable' ? 'border-red-200' : 'border-slate-200'} rounded-2xl px-4 py-3.5 text-sm font-bold text-gray-900`}
                  placeholder="Enter Pincode"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={pincode}
                onChangeText={(val) => {
                  setPincode(val);
                  if (pincodeStatus) setPincodeStatus(null);
                  if (val.length === 6) {
                    checkPincode(val);
                  }
                }}
                />
              </View>
              <TouchableOpacity
                onPress={() => checkPincode()}
                disabled={pincode.length !== 6 || pincodeStatus === 'loading'}
                style={tw`bg-gray-900 px-6 rounded-2xl items-center justify-center`}
              >
                {pincodeStatus === 'loading' ? (
                  <ActivityIndicator size="small" color="white" />
                ) : (
                  <Text style={tw`text-white font-black text-xs uppercase tracking-widest`}>Check</Text>
                )}
              </TouchableOpacity>
            </View>

            {pincodeStatus === 'available' && deliveryData && (
              <View style={tw`mt-4 flex-row items-center bg-white p-3 rounded-2xl border border-rose-100`}>
                <Icon name="airplane-outline" size={18} color="#7C3AED" />
                <View style={tw`ml-3`}>
                  <Text style={tw`text-gray-900 text-xs font-black`}>Delivery to {deliveryData.city}, {deliveryData.state}</Text>
                  <Text style={tw`text-gray-400 text-[10px] font-bold mt-0.5`}>Estimated Delivery: 2-4 Business Days</Text>
                </View>
              </View>
            )}

            {pincodeStatus === 'unavailable' && (
              <View style={tw`mt-3 flex-row items-center px-1`}>
                <Icon name="alert-circle" size={16} color="#EF4444" />
                <Text style={tw`ml-2 text-red-500 text-[11px] font-bold`}>Sorry, we don't deliver here yet.</Text>
              </View>
            )}
          </View>

          {/* Quantity Selector */}
          <View style={tw`mt-8`}>
            <Text style={tw`text-lg font-black text-gray-900 mb-3`}>Quantity</Text>
            <View style={tw`flex-row items-center bg-gray-100 self-start rounded-2xl p-1.5`}>
              <TouchableOpacity
                onPress={() => setQuantity(Math.max(1, quantity - 1))}
                style={tw`w-12 h-12 bg-white rounded-xl items-center justify-center shadow-sm`}
              >
                <Icon name="remove" size={24} color="#1F2937" />
              </TouchableOpacity>
              <Text style={tw`px-8 font-black text-xl text-gray-900`}>{quantity}</Text>
              <TouchableOpacity
                onPress={() => setQuantity(quantity + 1)}
                style={tw`w-12 h-12 bg-white rounded-xl items-center justify-center shadow-sm`}
              >
                <Icon name="add" size={24} color="#1F2937" />
              </TouchableOpacity>
            </View>
          </View>

          <View style={tw`mt-8`}>
            <Text style={tw`text-lg font-black text-gray-900`}>Description</Text>
            <Text style={tw`text-gray-500 mt-3 leading-6 text-base text-justify`}>
              {product.description || 'No description available for this product.'}
            </Text>
          </View>

          {/* Features */}
          <View style={tw`mt-10`}>
             <View style={tw`bg-rose-50 p-4 rounded-3xl w-[31%] items-center border border-rose-100`}>
               <Icon name="return-down-back-outline" size={28} color="#7C3AED" />
               <Text style={tw`text-gray-900 font-bold mt-2 text-[10px] text-center`}>2 Days Return & Replacement</Text>
             </View>
          </View>
        </View>

        {/* Reviews Section */}
        <ReviewsSection
          productId={id}
          isLoggedIn={isLoggedIn}
          onWriteReview={() =>
            navigation.navigate('WriteReview', {
              productId: id,
              productName: product.name,
              productImage: images[0],
            })
          }
        />

        {/* Similar Products Section */}
        <View style={tw`mt-6 px-6`}>
          <SimilarProduct
            categoryId={product.category}
            subCategoryId={product.subCategory}
            currentProductId={id}
          />
        </View>
      </ScrollView>

      {/* Sticky Footer */}
      <View style={tw`bg-white pt-3 pb-6 px-5 border-t border-gray-100`}>
        <View style={tw`flex-row items-center gap-3`}>
          <TouchableOpacity
            disabled={!canPurchase}
            style={tw`flex-1 ${canPurchase ? 'bg-rose-500' : 'bg-gray-200'} py-4 rounded-2xl items-center flex-row justify-center gap-2`}
            onPress={handleAddToCart}
          >            {cartLoading ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <>
                <Icon name="cart-outline" size={20} color={canPurchase ? 'white' : '#9CA3AF'} />
                <Text style={tw`text-sm font-black ${canPurchase ? 'text-white' : 'text-gray-400'}`}>Add to Cart</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            disabled={!canPurchase}
            style={tw`flex-1 ${canPurchase ? 'bg-gray-900' : 'bg-gray-200'} py-4 rounded-2xl items-center flex-row justify-center gap-2`}
            onPress={async () => {
              await handleAddToCart();
              navigation.navigate('Main', { screen: 'Cart' });
            }}
          >
            <Icon name="flash-outline" size={20} color={canPurchase ? 'white' : '#9CA3AF'} />
            <Text style={tw`text-sm font-black ${canPurchase ? 'text-white' : 'text-gray-400'}`}>Buy Now</Text>
          </TouchableOpacity>
        </View>
        {!pincodeStatus && (
          <Text style={tw`text-center text-[11px] text-red-500 font-bold mt-2`}>Check delivery pincode above to enable purchase</Text>
        )}
        {pincodeStatus === 'unavailable' && (
          <Text style={tw`text-center text-[11px] text-red-500 font-bold mt-2`}>Delivery not available at this pincode</Text>
        )}
      </View>
    </SafeAreaView>
  );
};

export default ProductDetails
