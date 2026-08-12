import { View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import React, { useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '../../redux/store';
import { fetchProductReviews } from '../../redux/reviewSlice';
import tw from 'twrnc';
import Icon from 'react-native-vector-icons/Ionicons';
import ReviewCard, { StarRow } from './ReviewCard';

const RATING_LABELS: Record<number, string> = {
  5: 'Excellent',
  4: 'Good',
  3: 'Average',
  2: 'Poor',
  1: 'Bad',
};

const ReviewsSection = ({
  productId,
  onWriteReview,
  isLoggedIn,
}: {
  productId: string;
  onWriteReview: () => void;
  isLoggedIn: boolean;
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const { productReviews, productSummary, loading, error } = useSelector((state: RootState) => state.reviews);

  const load = useCallback(() => {
    dispatch(fetchProductReviews({ productId, page: 1, limit: 10, sortBy: 'newest' }));
  }, [dispatch, productId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleWriteReview = () => {
    if (!isLoggedIn) {
      Alert.alert('Login Required', 'Please login to write a review.');
      return;
    }
    onWriteReview();
  };

  const summary = productSummary;

  return (
    <View style={tw`mt-8 px-6`}>
      <View style={tw`flex-row items-center justify-between mb-4`}>
        <View style={tw`flex-row items-center`}>
          <Icon name="chatbubble-ellipses-outline" size={20} color="#1F2937" />
          <Text style={tw`ml-2 text-lg font-black text-gray-900`}>Ratings & Reviews</Text>
        </View>
        <TouchableOpacity
          onPress={handleWriteReview}
          style={tw`bg-gray-900 px-4 py-2.5 rounded-2xl flex-row items-center`}
        >
          <Icon name="create-outline" size={15} color="white" />
          <Text style={tw`text-white font-black text-[10px] uppercase ml-1`}>Write Review</Text>
        </TouchableOpacity>
      </View>

      {loading && productReviews.length === 0 ? (
        <View style={tw`py-10 items-center`}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      ) : error ? (
        <View style={tw`py-10 items-center`}>
          <Text style={tw`text-red-500 font-bold text-sm text-center`}>{error}</Text>
          <TouchableOpacity onPress={load} style={tw`mt-3 bg-rose-500 px-6 py-2 rounded-xl shadow-md shadow-rose-500/30`}>
            <Text style={tw`text-white font-bold text-xs`}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : summary && summary.total > 0 ? (
        <>
          <View style={tw`bg-gray-50 rounded-[28px] p-5 mb-4 border border-gray-100`}>
            <View style={tw`flex-row items-center justify-between`}>
              <View style={tw`items-center`}>
                <Text style={tw`text-5xl font-black text-gray-900`}>{summary.average.toFixed(1)}</Text>
                <StarRow rating={Math.round(summary.average)} size={16} />
                <Text style={tw`text-gray-400 text-[10px] font-bold mt-1`}>{summary.total} review{summary.total !== 1 ? 's' : ''}</Text>
              </View>
              <View style={tw`flex-1 ml-6`}>
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = summary.ratingCounts?.[star] || 0;
                  const pct = summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
                  return (
                    <View key={star} style={tw`flex-row items-center mb-1.5`}>
                      <Text style={tw`text-gray-400 text-[10px] font-bold w-4`}>{star}</Text>
                      <View style={tw`flex-1 h-1.5 bg-gray-200 rounded-full mx-2 overflow-hidden`}>
                        <View style={[tw`h-full bg-yellow-400 rounded-full`, { width: `${pct}%` }]} />
                      </View>
                      <Text style={tw`text-gray-400 text-[10px] font-bold w-8 text-right`}>{count}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
            <Text style={tw`text-center text-gray-500 text-[11px] font-bold mt-3`}>
              {RATING_LABELS[Math.round(summary.average)] || ''}
            </Text>
          </View>

          {productReviews.map((review) => (
            <ReviewCard key={review._id} review={review} />
          ))}

          {summary.total > productReviews.length && (
            <TouchableOpacity
              onPress={() =>
                dispatch(
                  fetchProductReviews({ productId, page: 2, limit: summary.total, sortBy: 'newest' })
                )
              }
              style={tw`border-2 border-gray-200 rounded-2xl py-3 items-center`}
            >
              <Text style={tw`text-gray-900 font-black text-xs uppercase`}>View All Reviews</Text>
            </TouchableOpacity>
          )}
        </>
      ) : (
        <View style={tw`bg-gray-50 rounded-[28px] py-10 items-center border border-gray-100`}>
          <Icon name="chatbubble-ellipses-outline" size={44} color="#D1D5DB" />
          <Text style={tw`text-gray-900 font-black text-base mt-3`}>No Reviews Yet</Text>
          <Text style={tw`text-gray-400 text-center text-xs mt-1 px-8`}>
            Be the first to review this product. Share your experience with other buyers.
          </Text>
        </View>
      )}
    </View>
  );
};

export default ReviewsSection;
