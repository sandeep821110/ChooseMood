import { View, Text, SafeAreaView, TouchableOpacity, ActivityIndicator, Alert, ScrollView } from 'react-native'
import React, { useState } from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useNavigation, useRoute } from '@react-navigation/native'
import { useSelector, useDispatch } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { clearCart, clearCartOnServer } from '../../redux/cartSlice'
import { logoutUser } from '../../redux/authSlice'
import RazorpayCheckout from 'react-native-razorpay'
import api from '../utils/api'
import { API } from '../utils/config'
import Header from '../Header'
import { formatPrice } from '../utils/price'

const PaymentOption = ({ id, title, icon, subtitle, selectedMethod, onSelect }: any) => (
  <TouchableOpacity
    onPress={() => onSelect(id)}
    activeOpacity={0.7}
    style={tw`mb-4 p-5 rounded-[30px] border-2 flex-row items-center ${
      selectedMethod === id ? 'border-blue-600 bg-blue-50' : 'border-gray-100 bg-white'
    }`}
  >
    <View style={tw`w-12 h-12 rounded-2xl bg-gray-100 items-center justify-center mr-4`}>
      <Icon name={icon} size={24} color={selectedMethod === id ? '#2563EB' : '#4B5563'} />
    </View>
    <View style={tw`flex-1`}>
      <Text style={tw`text-base font-black text-gray-900`}>{title}</Text>
      <Text style={tw`text-xs text-gray-500 font-medium`}>{subtitle}</Text>
    </View>
    <View style={tw`w-6 h-6 rounded-full border-2 items-center justify-center ${
      selectedMethod === id ? 'border-blue-600 bg-blue-600' : 'border-gray-300'
    }`}>
      {selectedMethod === id && <Icon name="checkmark" size={14} color="white" />}
    </View>
  </TouchableOpacity>
);

const PaymentScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch<AppDispatch>();
  const { orderData } = route.params || {};
  const user = useSelector((state: RootState) => state.auth.user);

  const [loading, setLoading] = useState(false);
  const [selectedMethod, setSelectedMethod] = useState('cod');

  const getPaymentMethodForBackend = (method: string) => {
    switch (method) {
      case 'cod': return 'COD';
      case 'razorpay': return 'RAZORPAY';
      default: return 'COD';
    }
  };

  const handlePayment = async () => {
    setLoading(true);
    try {
      const pm = getPaymentMethodForBackend(selectedMethod);

      const shippingAddress = orderData?.shippingAddress || {};
      if (!shippingAddress.email && user?.email) {
        shippingAddress.email = user.email;
      }

      const payload = {
        items: orderData?.items || [],
        shippingAddress,
        totalAmount: orderData?.totalAmount,
        paymentMethod: pm,
        shippingPrice: 0,
        itemsPrice: orderData?.itemsPrice || orderData?.subtotal || 0,
        couponCode: orderData?.couponCode || null,
        couponDiscount: orderData?.couponDiscount || 0,
      };

      if (pm === 'COD') {
        const response = await api.post(API.ORDERS, payload);
        const createdOrder = response.data?.order || response.data;
        if (!createdOrder || !createdOrder._id) {
          throw new Error(response.data?.message || 'Failed to create order');
        }
        await dispatch(clearCartOnServer());
        dispatch(clearCart());
        navigation.reset({
          index: 0,
          routes: [{ name: 'OrderSuccess', params: { order: createdOrder } }],
        });
        return;
      }

      // Razorpay flow — create Razorpay order FIRST (no orderId — amount only)
      // so no local order is created unless payment succeeds
      const paymentRes = await api.post(`${API.PAYMENTS}/create`, {
        amount: orderData?.totalAmount,
        currency: 'INR',
      });
      const { data: rzpData, ...rzpRest } = paymentRes.data;
      const razorpayOrder = rzpData ? { ...rzpRest, ...rzpData } : paymentRes.data;

      if (!razorpayOrder.id || !razorpayOrder.key_id) {
        console.error('[Razorpay] Invalid response from create endpoint:', JSON.stringify(razorpayOrder, null, 2));
        throw new Error(
          `Payment gateway returned incomplete data. ` +
          `Has id: ${!!razorpayOrder.id}, Has key_id: ${!!razorpayOrder.key_id}. ` +
          `Keys in response: ${Object.keys(razorpayOrder).join(', ') || '(empty object)'}`
        );
      }

      const amountInPaise = Math.round(Number(razorpayOrder.amountPaise || razorpayOrder.amount || 0));
      if (amountInPaise <= 0) {
        throw new Error(`Invalid payment amount: ${amountInPaise} (raw: ${razorpayOrder.amountPaise || razorpayOrder.amount})`);
      }

      const options = {
        key: razorpayOrder.key_id,
        amount: amountInPaise,
        currency: razorpayOrder.currency || 'INR',
        name: 'ChooseMood',
        description: `Pay ₹${formatPrice(orderData?.totalAmount || 0)}`,
        order_id: razorpayOrder.id,
        prefill: {
          email: user?.email || shippingAddress.email || '',
          contact: shippingAddress.phone || '9999999999',
        },
        theme: { color: '#2563EB' },
        method: {
          upi: true,
          card: true,
          netbanking: true,
          wallet: true,
          emi: true,
        },
      };

      if (__DEV__) {
        console.log('[Razorpay] Opening checkout with options:', JSON.stringify({
          key_prefix: options.key?.substring(0, 12) + '...',
          amount: options.amount,
          currency: options.currency,
          order_id: options.order_id,
        }));
      }

      let razorpayResult;
      try {
        razorpayResult = await RazorpayCheckout.open(options);
      } catch (rzpError: any) {
        if (__DEV__) {
          console.error('[Razorpay] SDK error:', JSON.stringify({
            code: rzpError.code, description: rzpError.description,
            source: rzpError.source, step: rzpError.step,
            reason: rzpError.reason, metadata: rzpError.metadata,
          }));
        }
        throw { isRazorpayError: true, code: rzpError.code, description: rzpError.description, message: rzpError.message || rzpError.description, metadata: rzpError.metadata };
      }

      // Payment succeeded — now create the local order
      const response = await api.post(API.ORDERS, payload);
      const createdOrder = response.data?.order || response.data;
      if (!createdOrder || !createdOrder._id) {
        throw new Error(response.data?.message || 'Failed to create order after payment');
      }

      await api.post(`${API.PAYMENTS}/verify`, {
        orderId: createdOrder._id,
        razorpay_order_id: razorpayResult.razorpay_order_id,
        razorpay_payment_id: razorpayResult.razorpay_payment_id,
        razorpay_signature: razorpayResult.razorpay_signature,
      });

      await api.patch(`${API.ORDERS}/${createdOrder._id}/payment`, {
        paymentStatus: 'PAID',
        paymentId: razorpayResult.razorpay_payment_id,
        paymentMethod: 'RAZORPAY',
      }).catch(() => {});

      await dispatch(clearCartOnServer());
      dispatch(clearCart());
      navigation.reset({
        index: 0,
        routes: [{ name: 'OrderSuccess', params: { order: createdOrder } }],
      });
    } catch (error: any) {
      // Razorpay checkout SDK error (native module threw)
      if (error.isRazorpayError) {
        const rzpMsg = error.description || error.message || 'Unknown Razorpay error';
        const metaInfo = error.metadata ? ` | order=${error.metadata.order_id || ''} payment=${error.metadata.payment_id || ''}` : '';
        Alert.alert('Payment Failed', `Razorpay SDK: ${rzpMsg}${error.code ? ` (code=${error.code})` : ''}${metaInfo}`);
        return;
      }

      // API response error
      const status = error.response?.status;
      const code = error.response?.data?.code;
      const data = error.response?.data;
      let message = error.response?.data?.message || error.message || 'Transaction could not be completed';

      // Unwrap nested errors (payment controller wraps forwarded service errors)
      if (data?.error) {
        if (typeof data.error === 'object') {
          message = data.error.message || data.error.description || data.error.error?.description || JSON.stringify(data.error);
        } else {
          message = data.error;
        }
      }

      if (status === 401) {
        dispatch(logoutUser() as any);
        Alert.alert(
          'Session Expired',
          'Your session has expired. Please log in again.',
          [{ text: 'OK', onPress: () => navigation.navigate('Login') }]
        );
      } else if (status === 400 && message?.includes('Razorpay keys')) {
        Alert.alert(
          'Payment Unavailable',
          'Online payment is not configured. Please try Cash on Delivery.',
          [{ text: 'OK' }]
        );
      } else if (status === 500) {
        Alert.alert(
          'Server Error',
          `${message}\n\nPlease try again or use Cash on Delivery.`,
          [{ text: 'OK' }]
        );
      } else {
        Alert.alert('Payment Failed', `${message}${code ? ` (${code})` : ''}${status ? ` [status=${status}]` : ''}`);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-white`}>
      <Header title="Payment" subtitle="Choose your preferred method" showBack onBack={() => navigation.goBack()} />

      <ScrollView contentContainerStyle={tw`p-6`}>
        <View style={tw`bg-gray-900 p-6 rounded-[35px] mb-8 shadow-xl`}>
          <View style={tw`flex-row justify-between items-start mb-2`}>
            <Text style={tw`text-gray-400 text-xs font-black uppercase tracking-widest`}>Amount to Pay</Text>
            <View style={tw`px-2.5 py-0.5 rounded-full border border-amber-500/40 bg-amber-500/20`}>
              <Text style={tw`text-[9px] font-black uppercase tracking-wider text-amber-400`}>TEST MODE</Text>
            </View>
          </View>
          <Text style={tw`text-white text-4xl font-black mb-4`}>₹{formatPrice(orderData?.totalAmount || 0)}</Text>
          <View style={tw`h-px bg-gray-800 mb-4`} />
          <View style={tw`space-y-2 mb-3`}>
            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-gray-400 text-xs font-bold`}>Subtotal</Text>
              <Text style={tw`text-white text-xs font-black`}>₹{formatPrice(orderData?.itemsPrice || 0)}</Text>
            </View>
            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-gray-400 text-xs font-bold`}>Shipping</Text>
              {orderData?.shippingPrice === 0 ? (
                <Text style={tw`text-green-400 text-xs font-black`}>FREE</Text>
              ) : (
                <Text style={tw`text-white text-xs font-black`}>₹{formatPrice(orderData?.shippingPrice || 0)}</Text>
              )}
            </View>
            {(orderData?.couponDiscount || 0) > 0 && (
              <View style={tw`flex-row justify-between`}>
                <Text style={tw`text-gray-400 text-xs font-bold`}>Coupon Discount</Text>
                <Text style={tw`text-emerald-400 text-xs font-black`}>-₹{formatPrice(orderData?.couponDiscount || 0)}</Text>
              </View>
            )}
          </View>
          <View style={tw`h-px bg-gray-800 mb-4`} />
          <View style={tw`flex-row justify-between`}>
            <Text style={tw`text-gray-400 text-xs font-bold`}>{orderData?.items?.length} Items</Text>
            <Text style={tw`text-blue-400 text-xs font-black uppercase`}>Secure Checkout</Text>
          </View>
        </View>

        <Text style={tw`text-lg font-black text-gray-900 mb-4 ml-2`}>Payment Methods</Text>

        <PaymentOption
          id="cod"
          title="Cash on Delivery"
          subtitle="Pay when you receive your order"
          icon="cash-outline"
          selectedMethod={selectedMethod}
          onSelect={setSelectedMethod}
        />

        <PaymentOption
          id="razorpay"
          title="Online Payment (Razorpay)"
          subtitle="Pay via UPI, Cards, or Net Banking"
          icon="card-outline"
          selectedMethod={selectedMethod}
          onSelect={setSelectedMethod}
        />

        <View style={tw`mt-4 bg-blue-50 p-4 rounded-2xl flex-row items-center`}>
          <Icon name="shield-checkmark" size={20} color="#2563EB" style={tw`mr-3`} />
          <Text style={tw`text-blue-800 text-[11px] font-bold flex-1`}>
            Your transaction is secured with end-to-end encryption.
          </Text>
        </View>
      </ScrollView>

      <View style={tw`p-6 border-t border-gray-100`}>
        <TouchableOpacity
          onPress={handlePayment}
          disabled={loading}
          style={tw`${loading ? 'bg-gray-300' : 'bg-blue-600'} py-5 rounded-[22px] shadow-lg items-center flex-row justify-center`}
        >
          {loading ? (
            <ActivityIndicator color="white" />
          ) : (
            <>
              <Text style={tw`text-white text-lg font-black uppercase tracking-widest mr-2`}>
                {selectedMethod === 'cod' ? 'Place Order' : `Pay ₹${formatPrice(orderData?.totalAmount || 0)}`}
              </Text>
              <Icon name="arrow-forward" size={24} color="white" />
            </>
          )}
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  )
}

export default PaymentScreen
