import { View, Text, Image } from 'react-native';
import React from 'react';
import tw from 'twrnc';
import Icon from 'react-native-vector-icons/Ionicons';
import { formatReviewImageUrl } from '../utils/config';

const StarRow = ({ rating, size = 14 }: { rating: number; size?: number }) => {
  return (
    <View style={tw`flex-row items-center gap-0.5`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Icon
          key={star}
          name={star <= Math.round(rating) ? 'star' : 'star-outline'}
          size={size}
          color={star <= Math.round(rating) ? '#FBBF24' : '#D1D5DB'}
        />
      ))}
    </View>
  );
};

const ReviewCard = ({ review }: { review: any }) => {
  const date = review.createdAt ? new Date(review.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

  return (
    <View style={tw`bg-white rounded-3xl p-5 mb-4 border border-gray-100 shadow-sm`}>
      <View style={tw`flex-row items-center mb-3`}>
        <View style={tw`w-11 h-11 bg-rose-100 rounded-full items-center justify-center mr-3`}>
          {review.userAvatar ? (
            <Image source={{ uri: formatReviewImageUrl(review.userAvatar) }} style={tw`w-11 h-11 rounded-full`} />
          ) : (
            <Text style={tw`text-rose-500 font-black text-lg`}>
              {(review.userName || 'V')[0]?.toUpperCase()}
            </Text>
          )}
        </View>
        <View style={tw`flex-1`}>
          <View style={tw`flex-row items-center`}>
            <Text style={tw`text-gray-900 font-black text-sm mr-2`}>{review.userName || 'Verified Buyer'}</Text>
            {review.verifiedPurchase && (
              <View style={tw`bg-emerald-50 px-2 py-0.5 rounded-full flex-row items-center`}>
                <Icon name="checkmark-circle" size={11} color="#059669" />
                <Text style={tw`text-emerald-600 text-[9px] font-black uppercase ml-0.5`}>Verified</Text>
              </View>
            )}
          </View>
          <Text style={tw`text-gray-400 text-[10px] font-medium mt-0.5`}>{date}</Text>
        </View>
        <StarRow rating={review.rating} />
      </View>

      {review.title ? (
        <Text style={tw`text-gray-900 font-black text-base mb-1`}>{review.title}</Text>
      ) : null}
      <Text style={tw`text-gray-600 leading-5 text-sm`}>{review.comment}</Text>

      {Array.isArray(review.images) && review.images.length > 0 && (
        <View style={tw`flex-row flex-wrap mt-3 gap-2`}>
          {review.images.map((img: string, index: number) => (
            <Image
              key={index}
              source={{ uri: formatReviewImageUrl(img) }}
              style={tw`w-20 h-20 rounded-2xl bg-gray-100`}
            />
          ))}
        </View>
      )}

      {review.helpfulCount > 0 && (
        <View style={tw`flex-row items-center mt-3 pt-3 border-t border-gray-50`}>
          <Icon name="thumbs-up-outline" size={13} color="#6B7280" />
          <Text style={tw`text-gray-400 text-[11px] font-bold ml-1`}>{review.helpfulCount} found this helpful</Text>
        </View>
      )}
    </View>
  );
};

export { StarRow };
export default ReviewCard;
