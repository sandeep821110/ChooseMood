import { View, Text, SafeAreaView, TouchableOpacity, Animated, Easing, Dimensions } from 'react-native'
import React, { useEffect, useRef, useState } from 'react'
import { useNavigation, useRoute } from '@react-navigation/native'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { formatPrice } from '../utils/price'

const { width, height } = Dimensions.get('window')

const CONFETTI_COLORS = ['#2563EB', '#FBBF24', '#EF4444', '#10B981', '#8B5CF6', '#F472B6', '#FB923C', '#06B6D4']
const CONFETTI_COUNT = 20

const OrderSuccessScreen = () => {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const { order } = route.params || {}
  const [countdown, setCountdown] = useState(10)

  const scaleAnim = useRef(new Animated.Value(0)).current
  const checkOpacity = useRef(new Animated.Value(0)).current
  const ringScale = useRef(new Animated.Value(0)).current
  const ringOpacity = useRef(new Animated.Value(1)).current
  const fadeAnim = useRef(new Animated.Value(0)).current
  const slideAnim = useRef(new Animated.Value(60)).current
  const btn1Anim = useRef(new Animated.Value(0)).current
  const btn2Anim = useRef(new Animated.Value(0)).current
  const countdownAnim = useRef(new Animated.Value(0)).current

  const confettiAnim = useRef(
    Array.from({ length: CONFETTI_COUNT }, () => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      opacity: new Animated.Value(0),
      rotate: new Animated.Value(0),
      scale: new Animated.Value(0),
    }))
  ).current

  useEffect(() => {
    Animated.sequence([
      Animated.spring(scaleAnim, {
        toValue: 1,
        friction: 3,
        tension: 35,
        useNativeDriver: true,
      }),
      Animated.timing(checkOpacity, {
        toValue: 1,
        duration: 300,
        useNativeDriver: true,
      }),
    ]).start()

    Animated.sequence([
      Animated.spring(ringScale, {
        toValue: 1,
        friction: 5,
        tension: 30,
        useNativeDriver: true,
      }),
      Animated.timing(ringOpacity, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start()

    confettiAnim.forEach((item, i) => {
      const delay = 300 + i * 60
      const angle = ((i / CONFETTI_COUNT) * 360 * (i % 2 === 0 ? 1 : 1.3)) * (Math.PI / 180)
      const distance = 120 + Math.random() * 120
      const xTarget = Math.cos(angle) * distance * (0.5 + Math.random() * 0.5)
      const yTarget = -Math.sin(angle) * distance * (0.4 + Math.random() * 0.6) - 60
      Animated.parallel([
        Animated.timing(item.x, {
          toValue: 1,
          duration: 1000 + Math.random() * 500,
          delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(item.y, {
          toValue: 1,
          duration: 1000 + Math.random() * 500,
          delay,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(item.opacity, {
          toValue: 1,
          duration: 200,
          delay,
          useNativeDriver: true,
        }),
        Animated.timing(item.rotate, {
          toValue: 1,
          duration: 1000 + Math.random() * 500,
          delay,
          easing: Easing.out(Easing.back(2)),
          useNativeDriver: true,
        }),
        Animated.spring(item.scale, {
          toValue: 1,
          friction: 6,
          tension: 60,
          delay,
          useNativeDriver: true,
        }),
      ]).start()
    })

    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        delay: 400,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        friction: 7,
        tension: 35,
        delay: 400,
        useNativeDriver: true,
      }),
    ]).start()

    Animated.spring(btn1Anim, {
      toValue: 1,
      friction: 5,
      tension: 30,
      delay: 700,
      useNativeDriver: true,
    }).start()

    Animated.spring(btn2Anim, {
      toValue: 1,
      friction: 5,
      tension: 30,
      delay: 800,
      useNativeDriver: true,
    }).start()

    Animated.timing(countdownAnim, {
      toValue: 1,
      duration: 600,
      delay: 1000,
      useNativeDriver: true,
    }).start()

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          return 0
        }
        return prev - 1
      })
    }, 1000)

    const navTimer = setTimeout(() => {
      navigation.reset({ index: 1, routes: [{ name: 'Main' }, { name: 'Orders' }] })
    }, 10000)

    return () => {
      clearInterval(timer)
      clearTimeout(navTimer)
    }
  }, [])

  return (
    <SafeAreaView style={tw`flex-1 bg-[#F8FAFC]`}>
      <View style={tw`flex-1 items-center justify-center px-6`}>
        {confettiAnim.map((item, i) => {
          const angle = ((i / CONFETTI_COUNT) * 360 * (i % 2 === 0 ? 1 : 1.3)) * (Math.PI / 180)
          const distance = 120 + Math.random() * 120
          const xTarget = Math.cos(angle) * distance * (0.5 + Math.random() * 0.5)
          const yTarget = -Math.sin(angle) * distance * (0.4 + Math.random() * 0.6) - 60
          const rotation = (i * 51 + 17) % 360
          return (
            <Animated.View
              key={i}
              style={{
                position: 'absolute',
                top: height * 0.24,
                left: width / 2 - 7,
                opacity: item.opacity,
                transform: [
                  {
                    translateX: item.x.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, xTarget],
                    }),
                  },
                  {
                    translateY: item.y.interpolate({
                      inputRange: [0, 1],
                      outputRange: [0, yTarget],
                    }),
                  },
                  {
                    rotate: item.rotate.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', `${rotation}deg`],
                    }),
                  },
                  { scale: item.scale },
                ],
              }}
            >
              <View
                style={{
                  width: i % 3 === 0 ? 16 : 10,
                  height: i % 3 === 0 ? 16 : 10,
                  borderRadius: i % 4 === 0 ? 8 : i % 3 === 0 ? 2 : 10,
                  backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
                  transform: [{ rotate: `${45 + i * 27}deg` }],
                }}
              />
            </Animated.View>
          )
        })}

        <Animated.View
          style={{
            transform: [{ scale: ringScale }],
            opacity: ringOpacity,
            position: 'absolute',
            top: height * 0.24 - 52,
          }}
        >
          <View
            style={{
              width: 104,
              height: 104,
              borderRadius: 52,
              borderWidth: 3,
              borderColor: '#10B981',
            }}
          />
        </Animated.View>

        <Animated.View
          style={{
            transform: [{ scale: scaleAnim }],
          }}
        >
          <View style={tw`w-24 h-24 rounded-full bg-emerald-100 items-center justify-center mb-8`}>
            <Animated.View style={{ opacity: checkOpacity }}>
              <Icon name="checkmark-circle" size={64} color="#10B981" />
            </Animated.View>
          </View>
        </Animated.View>

        <Animated.View
          style={{
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
            width: '100%',
          }}
        >
          <Text style={tw`text-3xl font-black text-gray-900 text-center mb-2`}>
            Order Placed! 🎉
          </Text>
          <Text style={tw`text-gray-400 text-center text-sm font-medium mb-6`}>
            Your order has been placed successfully.
          </Text>

          <View style={tw`bg-white rounded-[32px] p-6 w-full border border-gray-200/80 shadow-sm mb-8`}>
            <View style={tw`flex-row justify-between items-center mb-4 pb-4 border-b border-gray-100`}>
              <Text style={tw`text-gray-400 text-[10px] font-black uppercase tracking-widest`}>
                Order Number
              </Text>
              <Text style={tw`text-gray-900 font-black text-base`}>
                #{order?.orderNumber || order?.orderId || (order?._id ? order._id.slice(-8).toUpperCase() : 'N/A')}
              </Text>
            </View>

            {order?.items && order.items.length > 0 && (
              <View style={tw`flex-row justify-between items-center mb-3`}>
                <Text style={tw`text-gray-500 font-bold text-sm`}>Items</Text>
                <Text style={tw`text-gray-900 font-black text-sm`}>
                  {order.items.reduce((s: number, i: any) => s + (i.quantity || 1), 0)} item{order.items.reduce((s: number, i: any) => s + (i.quantity || 1), 0) !== 1 ? 's' : ''}
                </Text>
              </View>
            )}

            <View style={tw`flex-row justify-between items-center mb-3`}>
              <Text style={tw`text-gray-500 font-bold text-sm`}>Payment</Text>
              <View style={tw`px-3 py-1 rounded-full bg-emerald-50`}>
                <Text style={tw`text-emerald-600 text-[10px] font-black uppercase`}>
                  {order?.paymentMethod === 'COD' ? 'Cash on Delivery' : order?.paymentMethod === 'PAYU' ? 'PayU' : order?.paymentMethod === 'RAZORPAY' ? 'Razorpay' : order?.paymentStatus || 'Completed'}
                </Text>
              </View>
            </View>

            <View style={tw`h-px bg-gray-100 my-3`} />

            <View style={tw`flex-row justify-between items-center`}>
              <Text style={tw`text-gray-900 text-lg font-black`}>Total</Text>
              <Text style={tw`text-blue-600 text-2xl font-black`}>₹{formatPrice(order?.totalAmount || 0)}</Text>
            </View>
          </View>

          <Animated.View
            style={{
              transform: [{ scale: btn1Anim }],
            }}
          >
            <TouchableOpacity
              onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main' }, { name: 'Orders' }] })}
              activeOpacity={0.85}
              style={tw`bg-gray-900 py-5 rounded-[22px] items-center flex-row justify-center mb-3 w-full shadow-lg shadow-gray-900/30`}
            >
              <Icon name="cube-outline" size={20} color="white" />
              <Text style={tw`text-white text-base font-black uppercase tracking-widest ml-2`}>
                Track Order
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View
            style={{
              transform: [{ scale: btn2Anim }],
            }}
          >
            <TouchableOpacity
              onPress={() => navigation.reset({ index: 0, routes: [{ name: 'Main', params: { screen: 'Home' } }] })}
              activeOpacity={0.85}
              style={tw`bg-white py-5 rounded-[22px] items-center flex-row justify-center w-full border border-gray-200`}
            >
              <Icon name="home-outline" size={20} color="#1F2937" />
              <Text style={tw`text-gray-900 text-base font-black uppercase tracking-widest ml-2`}>
                Continue Shopping
              </Text>
            </TouchableOpacity>
          </Animated.View>

          <Animated.View
            style={{
              opacity: countdownAnim,
            }}
          >
            <Text style={tw`text-gray-400 text-center text-xs mt-6 font-medium`}>
              Redirecting to orders in {countdown}s...
            </Text>
          </Animated.View>
        </Animated.View>
      </View>
    </SafeAreaView>
  )
}

export default OrderSuccessScreen
