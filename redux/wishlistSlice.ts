import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../components/utils/api';
import { API } from '../components/utils/config';

interface WishlistState {
  items: any[];
  loading: boolean;
  error: string | null;
}

const initialState: WishlistState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchWishlist = createAsyncThunk(
  'wishlist/fetchWishlist',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get(API.WISHLIST);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch wishlist');
    }
  }
);

export const removeFromWishlist = createAsyncThunk(
  'wishlist/removeFromWishlist',
  async (productId: string, { rejectWithValue }) => {
    try {
      await api.delete(`${API.WISHLIST}/${productId}`);
      return productId;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to remove from wishlist');
    }
  }
);

export const toggleWishlist = createAsyncThunk(
  'wishlist/toggleWishlist',
  async (productId: string, { rejectWithValue }) => {
    try {
      const res = await api.post(`${API.WISHLIST}/toggle`, { productId });
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to toggle wishlist');
    }
  }
);

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchWishlist.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchWishlist.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.wishlist || action.payload?.items || action.payload?.products || action.payload || [];
      })
      .addCase(fetchWishlist.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch wishlist';
      })
      .addCase(removeFromWishlist.fulfilled, (state, action) => {
        const productId = action.payload;
        state.items = state.items.filter(
          (item) =>
            item.productId !== productId &&
            item._id !== productId &&
            item.productId?._id !== productId
        );
      })
      .addCase(toggleWishlist.pending, (state) => {
        state.error = null;
      })
      .addCase(toggleWishlist.fulfilled, (state, action) => {
        const result = action.payload;
        if (result?.wishlist) {
          state.items = result.wishlist;
        } else if (result?.items) {
          state.items = result.items;
        } else if (result?.products) {
          state.items = result.products;
        } else if (Array.isArray(result)) {
          state.items = result;
        }
      })
      .addCase(toggleWishlist.rejected, (state, action) => {
        state.error = (action.payload as string) || 'Failed to toggle wishlist';
      });
  },
});

export default wishlistSlice.reducer;
