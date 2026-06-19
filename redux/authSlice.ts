import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import storage from '../components/utils/storage';
import api from '../components/utils/api';
import { API } from '../components/utils/config';

interface User {
  name: string;
  email: string;
  _id: string;
}

interface Session {
  jti: string;
  device?: string;
  userAgent?: string;
  ip?: string;
  expiresIn?: number;
  isCurrent?: boolean;
}

interface AuthState {
  isAuthenticated: boolean;
  isInitialized: boolean;
  user: User | null;
  token: string | null;
  loading: boolean;
  sessions: Session[];
  sessionsLoading: boolean;
  passwordChangeSuccess: boolean;
}

const initialState: AuthState = {
  isAuthenticated: false,
  isInitialized: false,
  user: null,
  token: null,
  loading: false,
  sessions: [],
  sessionsLoading: false,
  passwordChangeSuccess: false,
};

export const restoreUser = createAsyncThunk(
  'auth/restoreUser',
  async ({ user, token }: { user: User; token: string }) => {
    await storage.setStringAsync('token', token);
    await storage.setBoolAsync('isAuthenticated', true);
    return { user, token };
  }
);

export const initializeAuth = createAsyncThunk(
  'auth/initializeAuth',
  async () => {
    const token = await storage.getStringAsync('token');
    if (!token) {
      return { isAuthenticated: false, user: null, token: null };
    }
    const userName = await storage.getStringAsync('userName');
    const userEmail = await storage.getStringAsync('userEmail');
    const userId = await storage.getStringAsync('userId');
    return {
      isAuthenticated: true,
      user: { name: userName || 'User', email: userEmail || '', _id: userId || '' },
      token,
    };
  }
);

export const logoutUser = createAsyncThunk(
  'auth/logoutUser',
  async () => {
    try {
      await api.post(`${API.AUTH}/logout`);
    } catch {
      // ignore network errors during logout
    }
    await storage.setStringAsync('token', '');
    await storage.setBoolAsync('isAuthenticated', false);
    await storage.setStringAsync('refreshToken', '');
    await storage.setStringAsync('userName', '');
    await storage.setStringAsync('userEmail', '');
    await storage.setStringAsync('userId', '');
  }
);

export const refreshAccessToken = createAsyncThunk(
  'auth/refreshAccessToken',
  async () => {
    const refreshToken = await storage.getStringAsync('refreshToken');
    const res = await axios.post(`${API.AUTH}/refresh-token`, { refreshToken });
    const newToken = res.data?.data?.accessToken || res.data?.accessToken || res.data?.token;
    const newRefreshToken = res.data?.data?.refreshToken || res.data?.refreshToken;
    if (newToken) {
      await storage.setStringAsync('token', newToken);
    }
    if (newRefreshToken) {
      await storage.setStringAsync('refreshToken', newRefreshToken);
    }
    return { token: newToken };
  }
);

export const changePasswordThunk = createAsyncThunk(
  'auth/changePassword',
  async ({ currentPassword, newPassword }: { currentPassword: string; newPassword: string }, { rejectWithValue }) => {
    try {
      const res = await api.post(`${API.AUTH}/change-password`, { currentPassword, newPassword });
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || err.message || 'Failed to change password');
    }
  }
);

export const listSessionsThunk = createAsyncThunk(
  'auth/listSessions',
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get(`${API.AUTH}/sessions`);
      return res.data?.data || res.data;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Failed to fetch sessions');
    }
  }
);

export const revokeSessionThunk = createAsyncThunk(
  'auth/revokeSession',
  async (jti: string, { rejectWithValue }) => {
    try {
      await api.delete(`${API.AUTH}/sessions/${jti}`);
      return jti;
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Failed to revoke session');
    }
  }
);

export const revokeAllSessionsThunk = createAsyncThunk(
  'auth/revokeAllSessions',
  async (_, { rejectWithValue }) => {
    try {
      await api.delete(`${API.AUTH}/sessions`);
    } catch (err: any) {
      return rejectWithValue(err.response?.data?.message || 'Failed to revoke all sessions');
    }
  }
);

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(restoreUser.fulfilled, (state, action) => {
        state.isAuthenticated = true;
        state.isInitialized = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.isAuthenticated = action.payload.isAuthenticated;
        state.isInitialized = true;
        state.user = action.payload.user;
        state.token = action.payload.token;
      })
      .addCase(logoutUser.fulfilled, () => initialState)
      .addCase(refreshAccessToken.fulfilled, (state, action) => {
        if (action.payload.token) {
          state.token = action.payload.token;
        }
      })
      .addCase(changePasswordThunk.pending, (state) => {
        state.loading = true;
        state.passwordChangeSuccess = false;
      })
      .addCase(changePasswordThunk.fulfilled, (state) => {
        state.loading = false;
        state.passwordChangeSuccess = true;
      })
      .addCase(changePasswordThunk.rejected, (state) => {
        state.loading = false;
        state.passwordChangeSuccess = false;
      })
      .addCase(listSessionsThunk.pending, (state) => {
        state.sessionsLoading = true;
      })
      .addCase(listSessionsThunk.fulfilled, (state, action) => {
        state.sessionsLoading = false;
        state.sessions = action.payload;
      })
      .addCase(listSessionsThunk.rejected, (state) => {
        state.sessionsLoading = false;
      })
      .addCase(revokeSessionThunk.fulfilled, (state, action) => {
        state.sessions = state.sessions.filter((s) => s.jti !== action.payload);
      })
      .addCase(revokeAllSessionsThunk.fulfilled, (state) => {
        state.sessions = state.sessions.filter((s) => s.isCurrent);
      });
  },
});

export default authSlice.reducer;
