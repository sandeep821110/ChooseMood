import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import api from '../components/utils/api';
import { API } from '../components/utils/config';

export interface Address {
  _id: string;
  fullName: string;
  email: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state?: string;
  pincode: string;
  landmark: string;
  isDefault: boolean;
  type?: string;
}

interface AddressState {
  addresses: Address[];
  loading: boolean;
  error: string | null;
}

const initialState: AddressState = {
  addresses: [],
  loading: false,
  error: null,
};

export const fetchAddresses = createAsyncThunk(
  'address/fetchAddresses',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get(API.ADDRESS);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to fetch addresses');
    }
  }
);

export const addAddress = createAsyncThunk(
  'address/addAddress',
  async (addressData: Partial<Address>, { rejectWithValue }) => {
    try {
      const res = await api.post(API.ADDRESS, addressData);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to add address');
    }
  }
);

export const updateAddress = createAsyncThunk(
  'address/updateAddress',
  async ({ id, addressData }: { id: string; addressData: Partial<Address> }, { rejectWithValue }) => {
    try {
      const res = await api.put(`${API.ADDRESS}/${id}`, addressData);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to update address');
    }
  }
);

export const deleteAddress = createAsyncThunk(
  'address/deleteAddress',
  async (id: string, { rejectWithValue }) => {
    try {
      await api.delete(`${API.ADDRESS}/${id}`);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to delete address');
    }
  }
);

export const setDefaultAddress = createAsyncThunk(
  'address/setDefaultAddress',
  async (id: string, { rejectWithValue }) => {
    try {
      const res = await api.patch(`${API.ADDRESS}/${id}/default`);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to set default address');
    }
  }
);

const addressSlice = createSlice({
  name: 'address',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAddresses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAddresses.fulfilled, (state, action) => {
        state.loading = false;
        state.addresses = action.payload?.addresses || action.payload || [];
      })
      .addCase(fetchAddresses.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to fetch addresses';
      })
      .addCase(addAddress.fulfilled, (state, action) => {
        const data = action.payload?.addresses || action.payload?.data || action.payload;
        if (Array.isArray(data)) state.addresses = data;
      })
      .addCase(addAddress.rejected, (state, action) => {
        state.error = (action.payload as string) || 'Failed to add address';
      })
      .addCase(updateAddress.fulfilled, (state, action) => {
        const data = action.payload?.addresses || action.payload?.data || action.payload;
        if (Array.isArray(data)) state.addresses = data;
      })
      .addCase(updateAddress.rejected, (state, action) => {
        state.error = (action.payload as string) || 'Failed to update address';
      })
      .addCase(deleteAddress.fulfilled, (state, action) => {
        state.addresses = state.addresses.filter((a) => a._id !== action.payload);
      })
      .addCase(deleteAddress.rejected, (state, action) => {
        state.error = (action.payload as string) || 'Failed to delete address';
      })
      .addCase(setDefaultAddress.fulfilled, (state, action) => {
        const data = action.payload?.addresses || action.payload?.data || action.payload;
        if (Array.isArray(data)) state.addresses = data;
      })
      .addCase(setDefaultAddress.rejected, (state, action) => {
        state.error = (action.payload as string) || 'Failed to set default address';
      });
  },
});

export default addressSlice.reducer;
