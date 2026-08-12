import {
  View,
  Image,
  FlatList,
  Dimensions,
  ActivityIndicator,
  Text,
  TouchableOpacity,
} from 'react-native'
import React, { useEffect, useState, useRef, useCallback, useMemo, memo } from 'react'
import { useNavigation } from '@react-navigation/native'
import api from '../utils/api'
import tw from 'twrnc'
import { API, formatImageUrl } from '../utils/config'

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const ITEM_WIDTH = SCREEN_WIDTH - 12;
const ITEM_HEIGHT = 220;
const AUTO_SCROLL_INTERVAL = 4000;

interface CarouselItem {
  imageUrl: string;
  title?: string;
  id?: string;
}

const PaginationDots = memo(({ totalDots, activeIndex }: { totalDots: number; activeIndex: number }) => (
  <View style={tw`flex-row justify-center absolute bottom-4 self-center gap-1.5`}>
    {Array.from({ length: totalDots }).map((_, index) => (
      <View
        key={`dot-${index}`}
        style={[
          tw`h-2 rounded-full`,
          { width: activeIndex === index ? 24 : 8 },
          activeIndex === index ? tw`bg-white shadow-sm` : tw`bg-white/50`,
        ]}
      />
    ))}
  </View>
));

const CarouselItemComponent = memo(({ item, index }: { item: CarouselItem; index: number }) => {
  const [imageError, setImageError] = useState(false);
  const [imageLoading, setImageLoading] = useState(true);
  const navigation = useNavigation<any>();

  const finalUrl = useMemo(() => {
    return formatImageUrl(item.imageUrl) || item.imageUrl;
  }, [item.imageUrl]);

  if (imageError) {
    return (
      <View style={{ width: ITEM_WIDTH, height: ITEM_HEIGHT }}>
        <View style={tw`flex-1 mx-1 bg-gray-100 justify-center items-center rounded-2xl border border-gray-200`}>
          <Text style={tw`text-gray-400 text-xs font-bold`}>Image unavailable</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={{ width: ITEM_WIDTH, height: ITEM_HEIGHT }}>
      <TouchableOpacity
        activeOpacity={0.9}
        onPress={() => navigation.navigate('Categories')}
        style={tw`flex-1 mx-1 rounded-2xl overflow-hidden shadow-lg bg-white`}
      >
        <Image
          source={{ uri: finalUrl }}
          style={tw`w-full h-full`}
          resizeMode="cover"
          onError={() => { setImageError(true); setImageLoading(false); }}
          onLoad={() => setImageLoading(false)}
        />
        {imageLoading && (
          <View style={tw`absolute inset-0 bg-gray-100 justify-center items-center`}>
            <ActivityIndicator color="#7C3AED" size="small" />
          </View>
        )}
        <View style={[tw`absolute inset-x-0 bottom-0 h-20 justify-end pb-4 px-5`, { backgroundColor: 'rgba(0,0,0,0.25)' }]}>
          <View style={tw`bg-white/95 rounded-full px-4 py-2 self-start flex-row items-center gap-1.5 shadow-sm`}>
            <Text style={tw`text-gray-900 text-xs font-black`}>Shop Now</Text>
            <Text style={tw`text-rose-500 text-sm font-black`}>→</Text>
          </View>
        </View>
      </TouchableOpacity>
    </View>
  );
});

const CarouselSlider = () => {
  const [images, setImages] = useState<CarouselItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const scrollIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetchCarousel = useCallback(async () => {
    try {
      const res = await api.get(API.CAROUSEL);
      const rawData = res.data?.data || res.data;
      const processedImages: CarouselItem[] = [];

      if (Array.isArray(rawData)) {
        rawData.forEach((item: any) => {
          if (Array.isArray(item.images)) {
            item.images.forEach((img: string) => {
              processedImages.push({ imageUrl: img, title: item.title, id: item._id || item.id });
            });
          } else if (item.imageUrl || item.image) {
            processedImages.push({ imageUrl: item.imageUrl || item.image, title: item.title, id: item._id || item.id });
          }
        });
      }

      setImages(processedImages);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCarousel();
  }, [fetchCarousel]);

  useEffect(() => {
    if (images.length > 1) {
      scrollIntervalRef.current = setInterval(() => {
        setActiveIndex((prev) => {
          const next = (prev + 1) % images.length;
          flatListRef.current?.scrollToIndex({ index: next, animated: true });
          return next;
        });
      }, AUTO_SCROLL_INTERVAL);
      return () => {
        if (scrollIntervalRef.current) clearInterval(scrollIntervalRef.current);
      };
    }
  }, [images.length]);

  const onMomentumScrollEnd = useCallback((e: any) => {
    const index = Math.round(e.nativeEvent.contentOffset.x / ITEM_WIDTH);
    setActiveIndex(index);
  }, []);

  const renderItem = useCallback(({ item, index }: { item: CarouselItem; index: number }) => (
    <CarouselItemComponent item={item} index={index} />
  ), []);

  const keyExtractor = useCallback((_: any, index: number) => `carousel-${index}`, []);

  const getItemLayout = useCallback((_: any, index: number) => ({
    length: ITEM_WIDTH,
    offset: ITEM_WIDTH * index,
    index,
  }), []);

  if (loading) {
    return (
      <View style={tw`h-[220px] w-full justify-center items-center bg-gray-50 rounded-2xl`}>
        <ActivityIndicator color="#7C3AED" />
      </View>
    );
  }

  if (error || images.length === 0) return null;

  return (
    <View style={tw`w-full px-1.5`}>
      <FlatList
        ref={flatListRef}
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumScrollEnd}
        keyExtractor={keyExtractor}
        renderItem={renderItem}
        snapToInterval={ITEM_WIDTH}
        decelerationRate="fast"
        snapToAlignment="center"
        getItemLayout={getItemLayout}
      />
      <PaginationDots totalDots={images.length} activeIndex={activeIndex} />
    </View>
  );
};

export default CarouselSlider;
