import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../components/utils/api';
import { API } from '../components/utils/config';

export interface Review {
  _id: string;
  productId: string;
  userId: string;
  orderId?: string | null;
  rating: number;
  title?: string;
  comment: string;
  images: string[];
  verifiedPurchase: boolean;
  status: string;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewSummary {
  average: number;
  total: number;
  ratingCounts: Record<number, number>;
}

interface ReviewState {
  productReviews: Review[];
  productSummary: ReviewSummary | null;
  myReviews: Review[];
  loading: boolean;
  submitting: boolean;
  error: string | null;
}

const initialState: ReviewState = {
  productReviews: [],
  productSummary: null,
  myReviews: [],
  loading: false,
  submitting: false,
  error: null,
};

export const fetchProductReviews = createAsyncThunk(
  'reviews/fetchProductReviews',
  async (
    { productId, page = 1, limit = 10, sortBy = 'newest' }: { productId: string; page?: number; limit?: number; sortBy?: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await api.get(`${API.REVIEWS}/product/${productId}`, {
        params: { page, limit, sortBy },
      });
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to fetch reviews');
    }
  }
);

export const fetchMyReviews = createAsyncThunk(
  'reviews/fetchMyReviews',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get(`${API.REVIEWS}/my`);
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || err.message || 'Failed to fetch your reviews');
    }
  }
);

export const createReview = createAsyncThunk(
  'reviews/createReview',
  async (formData: FormData, { rejectWithValue }) => {
    try {
      const res = await api.post(API.REVIEWS, formData);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || err.response?.data?.message || err.message || 'Failed to submit review');
    }
  }
);

export const updateReview = createAsyncThunk(
  'reviews/updateReview',
  async ({ id, formData }: { id: string; formData: FormData }, { rejectWithValue }) => {
    try {
      const res = await api.put(`${API.REVIEWS}/${id}`, formData);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || err.message || 'Failed to update review');
    }
  }
);

export const deleteReview = createAsyncThunk(
  'reviews/deleteReview',
  async (id: string, { rejectWithValue }) => {
    try {
      const res = await api.delete(`${API.REVIEWS}/${id}`);
      return { id, data: res.data };
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.error || err.message || 'Failed to delete review');
    }
  }
);

const reviewSlice = createSlice({
  name: 'reviews',
  initialState,
  reducers: {
    clearProductReviews: (state) => {
      state.productReviews = [];
      state.productSummary = null;
    },
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProductReviews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProductReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.productReviews = action.payload?.reviews || [];
        state.productSummary = action.payload?.summary || null;
      })
      .addCase(fetchProductReviews.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch reviews';
      })
      .addCase(fetchMyReviews.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMyReviews.fulfilled, (state, action) => {
        state.loading = false;
        state.myReviews = action.payload?.reviews || [];
      })
      .addCase(fetchMyReviews.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch your reviews';
      })
      .addCase(createReview.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(createReview.fulfilled, (state, action) => {
        state.submitting = false;
        state.productReviews = [action.payload, ...state.productReviews];
        if (state.productSummary) {
          state.productSummary.total += 1;
          state.productSummary.average =
            Math.round(
              ((state.productSummary.average * (state.productSummary.total - 1) + action.payload.rating) / state.productSummary.total) * 10
            ) / 10;
          state.productSummary.ratingCounts[action.payload.rating] =
            (state.productSummary.ratingCounts[action.payload.rating] || 0) + 1;
        }
      })
      .addCase(createReview.rejected, (state, action) => {
        state.submitting = false;
        state.error = (action.payload as string) || 'Failed to submit review';
      })
      .addCase(updateReview.pending, (state) => {
        state.submitting = true;
        state.error = null;
      })
      .addCase(updateReview.fulfilled, (state, action) => {
        state.submitting = false;
        state.productReviews = state.productReviews.map((r) =>
          r._id === action.payload._id ? action.payload : r
        );
      })
      .addCase(updateReview.rejected, (state, action) => {
        state.submitting = false;
        state.error = (action.payload as string) || 'Failed to update review';
      })
      .addCase(deleteReview.pending, (state) => {
        state.loading = true;
      })
      .addCase(deleteReview.fulfilled, (state, action) => {
        state.loading = false;
        state.productReviews = state.productReviews.filter((r) => r._id !== action.payload.id);
        if (state.productSummary && state.productSummary.total > 0) {
          state.productSummary.total -= 1;
        }
      })
      .addCase(deleteReview.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to delete review';
      });
  },
});

export const { clearProductReviews, clearError } = reviewSlice.actions;

export default reviewSlice.reducer;
