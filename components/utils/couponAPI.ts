import api from './api';
import { API } from './config';

export const applyCouponAPI = async (code: string, orderAmount: number) => {
  const res = await api.post(`${API.COUPONS}/apply`, { code, orderAmount });
  return res.data;
};
