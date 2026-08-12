import {
  View,
  Text,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  Image,
  ScrollView,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import React, { useState } from 'react';
import { useNavigation, useRoute } from '@react-navigation/native';
import { launchImageLibrary, Asset } from 'react-native-image-picker';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '../../redux/store';
import { createReview, updateReview } from '../../redux/reviewSlice';
import tw from 'twrnc';
import Icon from 'react-native-vector-icons/Ionicons';
import { formatImageUrl, formatReviewImageUrl } from '../utils/config';
import storage from '../utils/storage';

const MAX_IMAGES = 5;

const pickImages = async (): Promise<Asset[] | null> => {
  const res = await launchImageLibrary({
    mediaType: 'photo',
    selectionLimit: MAX_IMAGES,
    quality: 0.7,
    maxWidth: 1600,
    maxHeight: 1600,
  });
  if (res.didCancel) return null;
  if (res.errorCode) {
    Alert.alert('Image Picker Error', res.errorMessage || 'Could not pick images');
    return null;
  }
  return res.assets || null;
};

const WriteReviewScreen = () => {
  const navigation = useNavigation<any>();
  const route = useRoute<any>();
  const dispatch = useDispatch<AppDispatch>();
  const submitting = useSelector((state: RootState) => state.reviews.submitting);

  const { productId, productName, productImage, orderId, existingReview } = route.params || {};

  const [rating, setRating] = useState(existingReview?.rating || 0);
  const [title, setTitle] = useState(existingReview?.title || '');
  const [comment, setComment] = useState(existingReview?.comment || '');
  const [images, setImages] = useState<Asset[]>([]);
  const [existingImages, setExistingImages] = useState<string[]>(existingReview?.images || []);
  const [pickerLoading, setPickerLoading] = useState(false);

  const removeExistingImage = (index: number) => {
    setExistingImages((prev) => prev.filter((_, i) => i !== index));
  };

  const removeNewImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handlePick = async () => {
    if (pickerLoading) return;
    setPickerLoading(true);
    try {
      const picked = await pickImages();
      if (picked) {
        const remaining = MAX_IMAGES - images.length - existingImages.length;
        const allowed = picked.slice(0, Math.max(remaining, 0));
        setImages((prev) => [...prev, ...allowed].slice(0, MAX_IMAGES));
        if (picked.length > remaining) {
          Alert.alert('Limit', `You can upload up to ${MAX_IMAGES} images.`);
        }
      }
    } finally {
      setPickerLoading(false);
    }
  };

  const buildFormData = () => {
    const formData = new FormData();
    formData.append('productId', productId);
    formData.append('rating', String(rating));
    if (title) formData.append('title', title);
    formData.append('comment', comment);
    if (orderId) formData.append('orderId', orderId);
    formData.append('userName', existingReview?.userName || '');

    const allImages = existingImages.filter((img) => img.startsWith('/uploads/'));
    if (allImages.length > 0) {
      formData.append('existingImages', JSON.stringify(allImages));
    }
    images.forEach((img, index) => {
      formData.append('images', {
        uri: img.uri,
        type: img.type || 'image/jpeg',
        name: img.fileName || `review-${Date.now()}-${index}.jpg`,
      } as any);
    });
    return formData;
  };

  const handleSubmit = async () => {
    if (!rating) {
      Alert.alert('Rating Required', 'Please select a star rating.');
      return;
    }
    if (!comment.trim()) {
      Alert.alert('Review Required', 'Please write your review.');
      return;
    }

    const storedName = await storage.getStringAsync('userName');
    const formData = buildFormData();

    try {
      if (existingReview) {
        await dispatch(updateReview({ id: existingReview._id, formData })).unwrap();
      } else {
        if (storedName) formData.append('userName', storedName);
        await dispatch(createReview(formData)).unwrap();
      }
      Alert.alert('Success', existingReview ? 'Review updated successfully!' : 'Thank you! Your review has been submitted.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err: any) {
      const message = typeof err === 'string' ? err : (err?.message || 'Failed to submit review');
      Alert.alert('Error', message);
    }
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-white`}>
      <View style={tw`px-4 py-3 flex-row items-center justify-between border-b border-gray-100`}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={tw`p-2`}>
          <Icon name="close" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={tw`text-lg font-black text-gray-900`}>
          {existingReview ? 'Edit Review' : 'Write a Review'}
        </Text>
        <TouchableOpacity
          onPress={handleSubmit}
          disabled={submitting}
          style={tw`px-4 py-2 rounded-2xl ${submitting ? 'bg-gray-200' : 'bg-gray-900'}`}
        >
          {submitting ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={tw`text-white font-black text-xs uppercase`}>Submit</Text>
          )}
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView
        style={tw`flex-1`}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={tw`p-6 pb-12`}>
          {productName ? (
            <View style={tw`flex-row items-center bg-gray-50 rounded-3xl p-4 mb-6 border border-gray-100`}>
              {productImage ? (
                <Image source={{ uri: formatImageUrl(productImage) }} style={tw`w-14 h-14 rounded-2xl bg-gray-100`} />
              ) : (
                <View style={tw`w-14 h-14 rounded-2xl bg-gray-200 items-center justify-center`}>
                  <Icon name="cube-outline" size={22} color="#9CA3AF" />
                </View>
              )}
              <Text style={tw`flex-1 ml-4 text-gray-900 font-black text-sm`} numberOfLines={2}>
                {productName}
              </Text>
            </View>
          ) : null}

          <Text style={tw`text-gray-900 font-black text-base mb-3`}>Your Rating</Text>
          <View style={tw`flex-row items-center justify-center gap-3 bg-gray-50 rounded-3xl py-6 mb-6`}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setRating(star)}>
                <Icon
                  name={star <= rating ? 'star' : 'star-outline'}
                  size={44}
                  color={star <= rating ? '#FBBF24' : '#D1D5DB'}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={tw`text-gray-900 font-black text-base mb-3`}>Title (optional)</Text>
          <TextInput
            style={tw`bg-gray-50 border-2 border-gray-100 rounded-3xl px-5 py-4 text-sm font-bold text-gray-900 mb-6`}
            placeholder="Summary of your experience"
            placeholderTextColor="#9CA3AF"
            maxLength={150}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={tw`text-gray-900 font-black text-base mb-3`}>Your Review</Text>
          <TextInput
            style={tw`bg-gray-50 border-2 border-gray-100 rounded-3xl px-5 py-4 text-sm font-bold text-gray-900 mb-6 min-h-32`}
            placeholder="Share details of your experience with this product..."
            placeholderTextColor="#9CA3AF"
            multiline
            maxLength={1000}
            value={comment}
            onChangeText={setComment}
          />

          <View style={tw`flex-row items-center justify-between mb-3`}>
            <Text style={tw`text-gray-900 font-black text-base`}>Add Photos</Text>
            <Text style={tw`text-gray-400 text-[11px] font-bold`}>{images.length + existingImages.length}/{MAX_IMAGES}</Text>
          </View>

          <View style={tw`flex-row flex-wrap gap-3 mb-6`}>
            {existingImages.map((img, index) => (
              <View key={`e-${index}`} style={tw`w-20 h-20`}>
                <Image source={{ uri: formatReviewImageUrl(img) }} style={tw`w-20 h-20 rounded-2xl bg-gray-100`} />
                <TouchableOpacity
                  onPress={() => removeExistingImage(index)}
                  style={tw`absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full items-center justify-center`}
                >
                  <Icon name="close" size={13} color="white" />
                </TouchableOpacity>
              </View>
            ))}
            {images.map((img, index) => (
              <View key={`n-${index}`} style={tw`w-20 h-20`}>
                <Image source={{ uri: img.uri }} style={tw`w-20 h-20 rounded-2xl bg-gray-100`} />
                <TouchableOpacity
                  onPress={() => removeNewImage(index)}
                  style={tw`absolute -top-2 -right-2 w-6 h-6 bg-red-500 rounded-full items-center justify-center`}
                >
                  <Icon name="close" size={13} color="white" />
                </TouchableOpacity>
              </View>
            ))}
            {images.length + existingImages.length < MAX_IMAGES && (
              <TouchableOpacity
                onPress={handlePick}
                style={tw`w-20 h-20 bg-gray-50 border-2 border-dashed border-gray-200 rounded-2xl items-center justify-center`}
              >
                {pickerLoading ? (
                  <ActivityIndicator size="small" color="#7C3AED" />
                ) : (
                  <>
                    <Icon name="camera-outline" size={24} color="#9CA3AF" />
                    <Text style={tw`text-gray-400 text-[9px] font-bold mt-1`}>Add</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={submitting}
            style={tw`bg-gray-900 py-4 rounded-3xl items-center ${submitting ? 'opacity-60' : ''}`}
          >
            {submitting ? (
              <ActivityIndicator size="small" color="white" />
            ) : (
              <Text style={tw`text-white font-black uppercase tracking-widest text-sm`}>
                {existingReview ? 'Update Review' : 'Submit Review'}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default WriteReviewScreen;
