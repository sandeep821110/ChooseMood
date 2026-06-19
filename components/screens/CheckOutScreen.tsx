import { View, Text, ScrollView, TouchableOpacity, Image, ActivityIndicator, Alert, TextInput } from 'react-native'
import React, { useState, useEffect } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useNavigation } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { fetchAddresses } from '../../redux/addressSlice'
import { applyCouponAPI } from '../utils/couponAPI'
import { formatImageUrl } from '../utils/config'
import { formatPrice } from '../utils/price'

const CheckOutScreen = () => {
  const navigation = useNavigation<any>();
  const dispatch = useDispatch<AppDispatch>();
  const { items: cartItems } = useSelector((state: RootState) => state.cart);
  const { addresses, loading: addressLoading } = useSelector((state: RootState) => state.address);
  const [selectedAddress, setSelectedAddress] = useState<any>(null);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<any>(null);
  const [discountAmount, setDiscountAmount] = useState(0);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchAddresses());
  }, [dispatch]);

  useEffect(() => {
    if (addresses.length > 0) {
      const defaultAddr = addresses.find(a => a.isDefault) || addresses[0];
      setSelectedAddress(defaultAddr);
    }
  }, [addresses]);

  const getDiscountedPrice = (product: any, fallbackPrice = 0) => {
    if (!product || typeof product !== 'object') return fallbackPrice;
    const price = product.price || 0;
    const discount = product.discount || 0;
    return discount > 0 ? Math.round(price * (1 - discount / 100)) : price;
  };

  const calculateSubtotal = () => {
    return Math.round(cartItems.reduce((acc, item) => {
      const product = item?.productId || {};
      const fallbackPrice = item?.price || 0;
      const finalPrice = getDiscountedPrice(product, fallbackPrice);
      return acc + (finalPrice * item.quantity);
    }, 0));
  };

  const subtotal = calculateSubtotal();
  const shipping = 0;
  const total = subtotal;
  const finalTotal = Math.max(0, Math.round(total - discountAmount));

  const handleApplyCoupon = async () => {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponError(null);
    try {
      const res = await applyCouponAPI(couponCode.trim(), total);
      const data = res?.data || res;
      setAppliedCoupon(data);
      setDiscountAmount(Math.round(data.discountAmount || 0));
      setCouponCode('');
      Alert.alert('Coupon Applied', `You saved ₹${formatPrice(data.discountAmount || 0)}!`);
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Invalid coupon code';
      setCouponError(msg);
      setAppliedCoupon(null);
      setDiscountAmount(0);
    } finally {
      setCouponLoading(false);
    }
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setDiscountAmount(0);
    setCouponCode('');
    setCouponError(null);
  };

  const handlePlaceOrder = async () => {
    if (!selectedAddress) {
      Alert.alert('Address Required', 'Please select a delivery address');
      return;
    }

    setIsPlacingOrder(true);
    try {
      const finalTotal = Math.max(0, Math.round(total - discountAmount));

      const orderData = {
        items: cartItems.map(item => {
          const rawImg = item.productId?.imageUrl || item.productId?.image || item.image || item.imageUrl;
          return {
            productId: item.productId?._id || item.productId,
            quantity: item.quantity,
            price: getDiscountedPrice(item.productId, item.price || 0),
            name: item.productId?.name,
            size: item.size || 'Free',
            image: formatUrl(Array.isArray(rawImg) ? rawImg[0] : rawImg),
          };
        }),
        shippingAddress: {
          fullName: selectedAddress.fullName,
          email: selectedAddress.email || '',
          addressLine1: selectedAddress.addressLine1,
          addressLine2: selectedAddress.addressLine2 || '',
          city: selectedAddress.city,
          pincode: selectedAddress.pincode,
          phone: selectedAddress.phoneNumber,
        },
        totalAmount: finalTotal,
        shippingPrice: shipping,
        itemsPrice: subtotal,
        couponCode: appliedCoupon?.code || null,
        couponDiscount: discountAmount || 0,
      };

      navigation.navigate('Payment', { orderData });
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const formatUrl = (url: any) => formatImageUrl(url);

  return (
    <SafeAreaView style={tw`flex-1 bg-white`} edges={['top']}>
      {/* Gradient Header */}
      <View style={tw`bg-blue-600 pb-8 rounded-b-[32px] shadow-lg px-6 pt-4`}>
        <View style={tw`flex-row items-center`}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={tw`bg-white/20 p-2.5 rounded-xl mr-4 border border-white/20`}
          >
            <Icon name="chevron-back" size={22} color="white" />
          </TouchableOpacity>
          <View>
            <Text style={tw`text-2xl font-black text-white`}>Checkout</Text>
            <Text style={tw`text-blue-200 text-xs font-bold`}>Finalize your order</Text>
          </View>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={tw`pb-4`}>
        {/* Delivery Address Section */}
        <View style={tw`p-6`}>
          <View style={tw`flex-row justify-between items-center mb-4`}>
            <Text style={tw`text-lg font-black text-gray-900`}>Delivery Address</Text>
            <TouchableOpacity onPress={() => navigation.navigate('Address')}>
              <Text style={tw`text-blue-600 font-bold text-sm`}>+ Add New</Text>
            </TouchableOpacity>
          </View>

          {addressLoading ? (
            <View style={tw`items-center py-8`}>
              <ActivityIndicator color="#3B82F6" size="large" />
              <Text style={tw`text-gray-500 mt-2 text-sm`}>Loading addresses...</Text>
            </View>
          ) : addresses.length === 0 ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('Address')}
              style={tw`bg-red-50 p-6 rounded-[24px] border border-dashed border-red-200 items-center`}
            >
              <Icon name="add-circle-outline" size={32} color="#EF4444" />
              <Text style={tw`text-red-600 font-black mt-2`}>Add Delivery Address</Text>
            </TouchableOpacity>
          ) : (
            <View>
              {addresses.map((address) => (
                <TouchableOpacity
                  key={address._id}
                  onPress={() => setSelectedAddress(address)}
                  style={tw`mb-3 rounded-[24px] border-2 p-4 ${
                    selectedAddress?._id === address._id
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-100 bg-white'
                  }`}
                >
                  <View style={tw`flex-row items-start`}>
                    <View
                      style={tw`w-5 h-5 rounded-full border-2 ${
                        selectedAddress?._id === address._id
                          ? 'border-blue-600 bg-blue-600'
                          : 'border-gray-300 bg-white'
                      } items-center justify-center mr-3 mt-0.5`}
                    >
                      {selectedAddress?._id === address._id && (
                        <Icon name="checkmark" size={12} color="white" />
                      )}
                    </View>

                    <View style={tw`flex-1`}>
                      <View style={tw`flex-row items-center justify-between mb-1`}>
                        <View style={tw`flex-row items-center gap-2 flex-1`}>
                          <Icon name="location" size={16} color="#3B82F6" />
                          <Text style={tw`text-gray-900 font-black text-sm`} numberOfLines={1}>{address.fullName}</Text>
                        </View>
                        <View style={tw`flex-row items-center gap-2`}>
                          <TouchableOpacity
                            onPress={() => navigation.navigate('Address')}
                            style={tw`p-1.5 bg-blue-100 rounded-lg`}
                          >
                            <Icon name="create-outline" size={14} color="#3B82F6" />
                          </TouchableOpacity>
                          <View style={tw`bg-blue-100 px-2 py-0.5 rounded-md`}>
                            <Text style={tw`text-blue-600 text-[9px] font-black uppercase`}>
                              {(address as any).type || 'Home'}
                            </Text>
                          </View>
                        </View>
                      </View>

                      <Text style={tw`text-gray-600 text-xs font-medium leading-4 ml-6 mb-1`}>
                        {address.addressLine1}
                        {address.addressLine2 ? `, ${address.addressLine2}` : ''}
                      </Text>
                      <Text style={tw`text-gray-500 text-xs font-medium ml-6 mb-1`}>
                        {address.city} - {address.pincode}
                      </Text>
                      {address.landmark && (
                        <Text style={tw`text-gray-400 text-xs ml-6 mb-1`}>
                          Landmark: {address.landmark}
                        </Text>
                      )}
                      <Text style={tw`text-gray-500 text-xs font-bold ml-6`}>
                        {address.phoneNumber}
                      </Text>

                      {address.isDefault && (
                        <View style={tw`mt-2 ml-6 flex-row items-center`}>
                          <View style={tw`bg-green-100 px-2 py-1 rounded`}>
                            <Text style={tw`text-green-700 text-[9px] font-black uppercase`}>
                              Default
                            </Text>
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>

        {/* Order Items Section */}
        <View style={tw`px-6`}>
          <Text style={tw`text-lg font-black text-gray-900 mb-4`}>Order Summary</Text>
          {cartItems.map((item, index) => {
            const product = item.productId;
            const rawImg = product?.imageUrl || product?.image || product?.images;
            const imageUrl = formatUrl(Array.isArray(rawImg) ? rawImg[0] : rawImg);

            return (
              <View key={index} style={tw`flex-row items-center mb-4 bg-gray-50 p-3 rounded-2xl`}>
                <View style={tw`w-16 h-16 bg-white rounded-xl overflow-hidden border border-gray-100`}>
                  {imageUrl ? (
                    <Image source={{ uri: imageUrl }} style={tw`w-full h-full`} resizeMode="contain" />
                  ) : (
                    <View style={tw`w-full h-full items-center justify-center`}>
                      <Icon name="image-outline" size={24} color="#D1D5DB" />
                    </View>
                  )}
                </View>
                <View style={tw`flex-1 ml-4`}>
                  <Text style={tw`text-gray-900 font-black text-sm`} numberOfLines={1}>{product?.name || 'Product'}</Text>
                  <Text style={tw`text-gray-400 text-xs font-bold`}>Qty: {item.quantity}</Text>
                </View>
                <Text style={tw`text-gray-900 font-black`}>₹{formatPrice(getDiscountedPrice(product, item.price || 0) * item.quantity)}</Text>
              </View>
            );
          })}
        </View>

        {/* Payment Method Section */}
        <View style={tw`p-6`}>
          <Text style={tw`text-lg font-black text-gray-900 mb-4`}>Payment Method</Text>
          <View style={tw`flex-row gap-3`}>
            {[
              { id: 'COD', label: 'Cash on Delivery', icon: 'cash-outline', desc: 'Pay when delivered' },
              { id: 'ONLINE', label: 'Online (Razorpay)', icon: 'card-outline', desc: 'Credit/Debit/UPI' },
            ].map((method) => (
              <TouchableOpacity
                key={method.id}
                onPress={() => setPaymentMethod(method.id)}
                style={tw`flex-1 p-4 rounded-2xl border-2 ${
                  paymentMethod === method.id ? 'border-blue-600 bg-blue-50' : 'border-gray-100 bg-white'
                } items-center`}
              >
                <View style={tw`w-10 h-10 rounded-full items-center justify-center ${paymentMethod === method.id ? 'bg-blue-100' : 'bg-gray-50'}`}>
                  <Icon name={method.icon as any} size={22} color={paymentMethod === method.id ? '#2563EB' : '#6B7280'} />
                </View>
                <Text style={tw`mt-2 text-xs font-black text-center ${
                  paymentMethod === method.id ? 'text-blue-600' : 'text-gray-800'
                }`}>
                  {method.label}
                </Text>
                <Text style={tw`mt-0.5 text-[10px] font-medium text-center ${
                  paymentMethod === method.id ? 'text-blue-400' : 'text-gray-400'
                }`}>
                  {method.desc}
                </Text>
                {paymentMethod === method.id && (
                  <View style={tw`mt-2 bg-blue-600 rounded-full px-2 py-0.5`}>
                    <Text style={tw`text-white text-[8px] font-black uppercase tracking-wider`}>Selected</Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Coupon Section */}
        <View style={tw`px-6 pt-2`}>
          <View style={tw`bg-white rounded-[32px] border border-gray-100 p-4`}>
            <Text style={tw`text-base font-black text-gray-900 mb-3`}>Have a coupon?</Text>
            {appliedCoupon ? (
              <View style={tw`bg-emerald-50 border border-emerald-200 rounded-2xl p-3 flex-row items-center`}>
                <View style={tw`flex-1`}>
                  <View style={tw`flex-row items-center gap-2`}>
                    <Icon name="pricetag" size={16} color="#059669" />
                    <Text style={tw`text-emerald-800 font-black text-sm`}>{appliedCoupon.code}</Text>
                  </View>
                  <Text style={tw`text-emerald-600 text-xs font-bold mt-0.5`}>-₹{discountAmount} off</Text>
                </View>
                <TouchableOpacity onPress={handleRemoveCoupon} style={tw`bg-red-50 p-2 rounded-xl`}>
                  <Icon name="close-outline" size={18} color="#DC2626" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={tw`flex-row gap-2`}>
                <TextInput
                  placeholder="Enter coupon code"
                  value={couponCode}
                  onChangeText={(text) => { setCouponCode(text); setCouponError(null); }}
                  autoCapitalize="characters"
                  style={tw`flex-1 bg-gray-50 rounded-2xl px-4 py-3 text-sm font-bold text-gray-900 border border-gray-100`}
                />
                <TouchableOpacity
                  onPress={handleApplyCoupon}
                  disabled={couponLoading || !couponCode.trim()}
                  style={tw`${couponLoading || !couponCode.trim() ? 'bg-gray-300' : 'bg-gray-900'} px-5 rounded-2xl items-center justify-center`}
                >
                  {couponLoading ? (
                    <ActivityIndicator color="white" size="small" />
                  ) : (
                    <Text style={tw`text-white font-black text-xs uppercase tracking-widest`}>Apply</Text>
                  )}
                </TouchableOpacity>
              </View>
            )}
            {couponError && (
              <Text style={tw`text-red-500 text-[11px] font-bold mt-2 ml-1`}>{couponError}</Text>
            )}
          </View>
        </View>

        {/* Billing Details Section */}
        <View style={tw`p-6 bg-gray-50 mx-6 mt-4 rounded-[32px] border border-gray-100`}>
          <View style={tw`flex-row justify-between mb-2`}>
            <Text style={tw`text-gray-500 font-bold`}>Subtotal</Text>
            <Text style={tw`text-gray-900 font-black`}>₹{subtotal}</Text>
          </View>
          <View style={tw`flex-row justify-between mb-2`}>
            <Text style={tw`text-gray-500 font-bold`}>Shipping</Text>
            {shipping === 0 ? (
              <View style={tw`bg-green-100 px-2.5 py-0.5 rounded-lg`}>
                <Text style={tw`text-green-700 text-xs font-black`}>FREE</Text>
              </View>
            ) : (
              <Text style={tw`text-gray-900 font-black`}>₹{shipping}</Text>
            )}
          </View>
          {shipping > 0 ? (
            <Text style={tw`text-gray-400 text-[10px] font-medium mb-2 ml-1`}>
              Free shipping on orders above ₹500 — add ₹{Math.max(0, 500 - subtotal)} more
            </Text>
          ) : (
            <Text style={tw`text-green-600 text-[10px] font-bold mb-2 ml-1`}>
              ✓ Free shipping applied
            </Text>
          )}
          {discountAmount > 0 && (
            <View style={tw`flex-row justify-between mb-2`}>
              <Text style={tw`text-gray-500 font-bold`}>Coupon Discount</Text>
              <Text style={tw`text-emerald-600 font-black`}>-₹{discountAmount}</Text>
            </View>
          )}
          <View style={tw`h-px bg-gray-200 my-3`} />
          <View style={tw`flex-row justify-between`}>
            <Text style={tw`text-gray-900 text-lg font-black`}>Total</Text>
            <Text style={tw`text-blue-600 text-xl font-black`}>₹{finalTotal}</Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <View style={tw`bottom-0 left-0 right-0 p-5 bg-white border-t border-gray-100`}>
        <View style={tw`flex-row justify-between items-center mb-3 px-1`}>
          <View>
            <Text style={tw`text-gray-400 text-xs font-medium`}>Total Amount</Text>
            <Text style={tw`text-blue-600 text-xl font-black`}>₹{finalTotal}</Text>
          </View>
          <TouchableOpacity
            onPress={handlePlaceOrder}
            disabled={isPlacingOrder || !selectedAddress}
            style={tw`${isPlacingOrder || !selectedAddress ? 'bg-gray-300' : 'bg-blue-600'} py-3.5 px-8 rounded-2xl items-center flex-row justify-center shadow-lg ${selectedAddress ? 'shadow-blue-600/30' : ''}`}
          >
            {isPlacingOrder ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Text style={tw`text-white text-base font-black uppercase tracking-wider mr-2`}>Place Order</Text>
                <Icon name="checkmark-done-circle" size={20} color="white" />
              </>
            )}
          </TouchableOpacity>
        </View>
        {!selectedAddress && (
          <Text style={tw`text-red-500 text-xs font-bold text-center`}>Please select a delivery address to continue</Text>
        )}
      </View>
    </SafeAreaView>
  );
};

export default CheckOutScreen
