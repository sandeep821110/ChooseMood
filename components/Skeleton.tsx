import React, { useEffect, useRef } from 'react'
import { Animated, View, Dimensions, StyleSheet } from 'react-native'

const { width: SCREEN_WIDTH } = Dimensions.get('window')

const Skeleton: React.FC<{
  width?: number | string
  height?: number
  borderRadius?: number
  style?: any
}> = ({ width = '100%', height = 20, borderRadius = 8, style }) => {
  const shimmerAnim = useRef(new Animated.Value(0)).current

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: true,
        }),
      ])
    )
    loop.start()
    return () => loop.stop()
  }, [shimmerAnim])

  return (
    <View
      style={[
        {
          width: width as any,
          height,
          borderRadius,
          backgroundColor: '#E5E7EB',
          overflow: 'hidden',
          position: 'relative',
        },
        style,
      ]}
    >
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: 'rgba(255,255,255,0.35)',
            transform: [
              {
                translateX: shimmerAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [-300, SCREEN_WIDTH + 300],
                }),
              },
            ],
          },
        ]}
      />
    </View>
  )
}

export const SkeletonCard: React.FC = () => (
  <View style={{ flex: 1, margin: 6 }}>
    <Skeleton width="100%" height={176} borderRadius={16} />
    <View style={{ padding: 10, gap: 8 }}>
      <Skeleton width="80%" height={14} borderRadius={4} />
      <Skeleton width="40%" height={10} borderRadius={4} />
      <Skeleton width="50%" height={16} borderRadius={4} />
      <Skeleton width="100%" height={36} borderRadius={10} />
    </View>
  </View>
)

export const SkeletonProductGrid: React.FC = () => (
  <View style={{ flexDirection: 'row', paddingHorizontal: 12 }}>
    <SkeletonCard />
    <SkeletonCard />
  </View>
)

export const SkeletonCarousel: React.FC = () => (
  <View style={{ paddingHorizontal: 20, gap: 10 }}>
    <Skeleton width="100%" height={180} borderRadius={20} />
    <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 6 }}>
      <Skeleton width={8} height={8} borderRadius={4} />
      <Skeleton width={8} height={8} borderRadius={4} />
      <Skeleton width={8} height={8} borderRadius={4} />
      <Skeleton width={8} height={8} borderRadius={4} />
    </View>
  </View>
)

export const SkeletonCategoryPills: React.FC = () => (
  <View style={{ flexDirection: 'row', paddingHorizontal: 20, gap: 8 }}>
    {[1, 2, 3, 4, 5].map((i) => (
      <Skeleton key={i} width={80} height={34} borderRadius={17} />
    ))}
  </View>
)

export const SkeletonHomeScreen: React.FC = () => (
  <View style={{ gap: 20 }}>
    <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 6 }}>
      <Skeleton width="60%" height={10} borderRadius={4} />
      <Skeleton width="40%" height={8} borderRadius={4} />
    </View>
    <SkeletonCategoryPills />
    <Skeleton width="100%" height={1} style={{ marginVertical: 4 }} />
    <SkeletonCarousel />
    <View style={{ paddingHorizontal: 20, gap: 4 }}>
      <Skeleton width="50%" height={20} borderRadius={4} />
      <Skeleton width="30%" height={12} borderRadius={4} />
    </View>
    <SkeletonProductGrid />
  </View>
)

export const SkeletonCartItem: React.FC = () => (
  <View style={{ flexDirection: 'row', padding: 14, marginHorizontal: 16, marginBottom: 12, backgroundColor: 'white', borderRadius: 24, gap: 12 }}>
    <Skeleton width={96} height={96} borderRadius={16} />
    <View style={{ flex: 1, gap: 8, justifyContent: 'center' }}>
      <Skeleton width="70%" height={14} borderRadius={4} />
      <Skeleton width="30%" height={12} borderRadius={4} />
      <Skeleton width="40%" height={18} borderRadius={4} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Skeleton width={80} height={32} borderRadius={8} />
        <Skeleton width={60} height={32} borderRadius={8} />
      </View>
    </View>
  </View>
)

export const SkeletonCategorySidebar: React.FC = () => (
  <View style={{ paddingTop: 20, alignItems: 'center', gap: 18 }}>
    {[1, 2, 3, 4, 5].map((i) => (
      <View key={i} style={{ alignItems: 'center', gap: 4 }}>
        <Skeleton width={52} height={52} borderRadius={16} />
        <Skeleton width={40} height={8} borderRadius={4} />
      </View>
    ))}
  </View>
)

export default Skeleton
