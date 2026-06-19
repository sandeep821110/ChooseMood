import React, { useEffect, useRef } from 'react'
import { Animated, Easing, View, Text, Dimensions, StyleSheet } from 'react-native'
import Icon from 'react-native-vector-icons/Ionicons'
import tw from 'twrnc'

const { width, height } = Dimensions.get('window')

const CLOTHES = [
  { icon: 'shirt', color: '#FFFFFF' },
  { icon: 'shirt', color: '#FCD34D' },
  { icon: 'shirt', color: '#60A5FA' },
  { icon: 'shirt', color: '#F472B6' },
  { icon: 'shirt', color: '#A78BFA' },
  { icon: 'shirt', color: '#34D399' },
  { icon: 'shirt', color: '#FB923C' },
  { icon: 'shirt', color: '#F87171' },
]

const ICON_SIZE = 44

interface ClothAnimationProps {
  onFinish?: () => void
  duration?: number
  title?: string
}

const ClothAnimation: React.FC<ClothAnimationProps> = ({
  onFinish,
  duration = 2000,
  title = 'Welcome',
}) => {
  const heroFloat = useRef(new Animated.Value(0)).current
  const heroScale = useRef(new Animated.Value(0)).current
  const fadeAnim = useRef(new Animated.Value(0)).current

  const flyIns = useRef(
    Array.from({ length: 7 }, () => ({
      x: new Animated.Value(0),
      y: new Animated.Value(0),
      rot: new Animated.Value(0),
      s: new Animated.Value(0),
    }))
  ).current

  useEffect(() => {
    Animated.parallel([
      Animated.loop(
        Animated.sequence([
          Animated.timing(heroFloat, {
            toValue: 1,
            duration: 1500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
          Animated.timing(heroFloat, {
            toValue: 0,
            duration: 1500,
            easing: Easing.inOut(Easing.sin),
            useNativeDriver: false,
          }),
        ]),
        { iterations: 2 }
      ),
      Animated.spring(heroScale, {
        toValue: 1,
        friction: 5,
        tension: 30,
        useNativeDriver: false,
      }),
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.exp),
        useNativeDriver: false,
      }),
    ]).start()

    const baseDelay = 200
    flyIns.forEach((item, i) => {
      const delay = baseDelay + i * 180

      setTimeout(() => {
        Animated.parallel([
          Animated.timing(item.x, {
            toValue: 1,
            duration: 900,
            easing: Easing.out(Easing.back(1.5)),
            useNativeDriver: false,
          }),
          Animated.timing(item.y, {
            toValue: 1,
            duration: 1000,
            easing: Easing.out(Easing.back(1.2)),
            useNativeDriver: false,
          }),
          Animated.timing(item.rot, {
            toValue: 1,
            duration: 800,
            easing: Easing.out(Easing.back(1.8)),
            useNativeDriver: false,
          }),
          Animated.timing(item.s, {
            toValue: 1,
            duration: 500,
            easing: Easing.out(Easing.exp),
            useNativeDriver: false,
          }),
        ]).start()
      }, delay)
    })

    const timer = setTimeout(() => {
      onFinish?.()
    }, duration)

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <View style={tw`flex-1 bg-[#0A1628] overflow-hidden`}>
      <View style={[StyleSheet.absoluteFill, tw`items-center justify-center`]}>
        <View style={tw`w-full h-0.5 bg-white/5 absolute`} />
      </View>

      {flyIns.map((item, i) => {
        const ci = (i + 1) % CLOTHES.length
        const xTarget = [180, -200, 160, -180, 140, -140, 190][i % 7]
        const yTarget = [-320, -280, -120, -180, -340, -240, -100][i % 7]
        const rotTarget = [0.6, -0.5, 0.8, -0.7, 0.4, -0.9, 0.3][i % 7]
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: width / 2 - ICON_SIZE / 2,
              top: height / 2 - ICON_SIZE / 2,
              opacity: item.s.interpolate({
                inputRange: [0, 1],
                outputRange: [0, 0.7],
              }),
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
                  rotate: item.rot.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0rad', `${rotTarget}rad`],
                  }),
                },
              ],
            }}
          >
            <Icon
              name={CLOTHES[ci].icon}
              size={ICON_SIZE * (0.7 + (i % 3) * 0.15)}
              color={CLOTHES[ci].color}
            />
          </Animated.View>
        )
      })}

      <Animated.View
        style={{
          position: 'absolute',
          left: width / 2 - ICON_SIZE,
          top: height / 2 - ICON_SIZE,
          transform: [
            {
              translateY: heroFloat.interpolate({
                inputRange: [0, 1],
                outputRange: [0, -14],
              }),
            },
            { scale: heroScale as any },
          ],
        }}
      >
        <View
          style={{
            width: ICON_SIZE * 2,
            height: ICON_SIZE * 2,
            borderRadius: ICON_SIZE,
            backgroundColor: 'rgba(255,255,255,0.08)',
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 1.5,
            borderColor: 'rgba(255,255,255,0.15)',
          }}
        >
          <Icon name="shirt" size={48} color="#FFFFFF" />
        </View>
      </Animated.View>

      <View style={tw`absolute bottom-0 left-0 right-0 h-40`}>
        <View style={tw`flex-1 justify-center items-center`}>
          <Animated.View style={{ opacity: fadeAnim as any }}>
            <Text style={tw`text-3xl font-black text-white text-center mb-2`}>
              {title}
            </Text>
            <View style={tw`h-0.5 w-24 bg-white/30 rounded-full mx-auto mb-3`} />
            <Text style={tw`text-sm text-white/50 text-center font-medium`}>
              Curating your style...
            </Text>
          </Animated.View>
        </View>
      </View>

      <View style={tw`absolute bottom-0 left-0 right-0 h-1`}>
        <Animated.View
          style={{
            height: '100%',
            width: '100%',
            backgroundColor: 'rgba(255,255,255,0.1)',
            transform: [
              {
                scaleX: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0, 1],
                }),
              },
            ],
          }}
        />
      </View>
    </View>
  )
}

export default ClothAnimation
