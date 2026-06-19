import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api from '../components/utils/api';
import { API } from '../components/utils/config';

export interface Order {
  _id: string;
  orderNumber?: string;
  items: {
    productId: string;
    quantity: number;
    price: number;
    name: string;
  }[];
  status: string;
  paymentStatus: string;
  paymentMethod?: string;
  totalAmount: number;
  itemsPrice?: number;
  shippingPrice?: number;
  couponCode?: string;
  couponDiscount?: number;
  orderId?: string;
  createdAt: string;
  shippingAddress?: {
    fullName: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
    phoneNumber: string;
  };
}

interface OrderState {
  orders: Order[];
  loading: boolean;
  error: string | null;
}

const initialState: OrderState = {
  orders: [],
  loading: false,
  error: null,
};

export const fetchOrders = createAsyncThunk(
  'orders/fetchOrders',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get(API.ORDERS);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch orders');
    }
  }
);

export const cancelOrder = createAsyncThunk(
  'orders/cancelOrder',
  async (orderId: string, { rejectWithValue }) => {
    try {
      const res = await api.post(`${API.ORDERS}/${orderId}/cancel`);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to cancel order');
    }
  }
);

const orderSlice = createSlice({
  name: 'orders',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchOrders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrders.fulfilled, (state, action) => {
        state.loading = false;
        state.orders = action.payload?.orders || action.payload || [];
      })
      .addCase(fetchOrders.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch orders';
      })
      .addCase(cancelOrder.pending, (state) => {
        state.loading = true;
      })
      .addCase(cancelOrder.fulfilled, (state, action) => {
        state.loading = false;
        const data = action.payload?.orders || action.payload?.data || action.payload;
        if (Array.isArray(data)) state.orders = data;
      })
      .addCase(cancelOrder.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to cancel order';
      });
  },
});

export default orderSlice.reducer;
