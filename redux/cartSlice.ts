import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../components/utils/api';
import { API } from '../components/utils/config';

interface CartItem {
  _id: string;
  productId: any;
  quantity: number;
  size?: string;
}

interface CartState {
  items: CartItem[];
  loading: boolean;
  error: string | null;
}

const initialState: CartState = {
  items: [],
  loading: false,
  error: null,
};

export const fetchCart = createAsyncThunk(
  'cart/fetchCart',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get(API.CART);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to fetch cart');
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async ({ productId, quantity, size }: { productId: string; quantity: number; size?: string }, { rejectWithValue }) => {
    try {
      const res = await api.post(`${API.CART}/add`, { productId, quantity, size });
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to add to cart');
    }
  }
);

export const removeFromCart = createAsyncThunk(
  'cart/removeFromCart',
  async ({ id, productId }: { id: string; productId: string }, { rejectWithValue }) => {
    try {
      await api.delete(`${API.CART}/remove/${productId}`);
      return { id, productId };
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to remove item');
    }
  }
);

export const updateCartQuantity = createAsyncThunk(
  'cart/updateCartQuantity',
  async ({ cartItemId, productId, quantity }: { cartItemId: string; productId: string; quantity: number }, { rejectWithValue }) => {
    try {
      const res = await api.put(`${API.CART}/update/${productId}`, { quantity });
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to update quantity');
    }
  }
);

export const clearCartOnServer = createAsyncThunk(
  'cart/clearCartOnServer',
  async (_, { rejectWithValue }) => {
    try {
      await api.delete(`${API.CART}/clear`);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.response?.data?.error || err.message || 'Failed to clear cart');
    }
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    clearCart() {
      return initialState;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || action.payload?.products || action.payload || [];
      })
      .addCase(fetchCart.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch cart';
      })
      .addCase(addToCart.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(addToCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = action.payload?.items || action.payload?.products || action.payload || state.items;
      })
      .addCase(addToCart.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to add to cart';
      })
      .addCase(removeFromCart.pending, (state) => {
        state.loading = true;
      })
      .addCase(removeFromCart.fulfilled, (state, action) => {
        state.loading = false;
        state.items = state.items.filter((item) => item._id !== action.payload.id);
      })
      .addCase(removeFromCart.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to remove item';
      })
      .addCase(updateCartQuantity.pending, (state) => {
        state.loading = true;
      })
      .addCase(updateCartQuantity.fulfilled, (state, action) => {
        state.loading = false;
        const { cartItemId, quantity } = action.meta.arg;
        const item = state.items.find(i => i._id === cartItemId);
        if (item) {
          item.quantity = quantity;
        }
      })
      .addCase(updateCartQuantity.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to update quantity';
      });
  },
});

export const { clearCart } = cartSlice.actions;
export default cartSlice.reducer;
