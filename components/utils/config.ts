import Config from 'react-native-config';

const service = (name: string, fallback: string) => {
  const value = Config[name];
  if (typeof value === 'string' && value.length > 0) {
    return value.replace(/\/+$/, '');
  }
  return fallback.replace(/\/+$/, '');
};

const getLiveUrl = (host: string, port: number) => `http://${host}:${port}`;

// ──────────────────────────────────────────────
// Service Endpoints — driven by .env (see .env.example)
// ──────────────────────────────────────────────
const HOSTS = {
  AUTH:     { host: '10.0.2.2',  port: 5000 },
  PRODUCTS: { host: '10.0.2.2',  port: 5001 },
  CART:     { host: '10.0.2.2',  port: 8001 },
  WISHLIST: { host: '10.0.2.2',  port: 5006 },
  ORDERS:   { host: '10.0.2.2',  port: 7000 },
  ADDRESS:  { host: '10.0.2.2',  port: 5015 },
  PINCODE:  { host: '10.0.2.2',  port: 5005 },
  CAROUSEL: { host: '10.0.2.2',  port: 5010 },
  TRACKING: { host: '10.0.2.2',  port: 2010 },
  QUERIES:  { host: '10.0.2.2',  port: 9010 },
  COUPONS:  { host: '10.0.2.2',  port: 5020 },
  PAYMENTS: { host: '10.0.2.2',  port: 8000 },
  SEARCH:   { host: '10.0.2.2',  port: 4010 },
  REVIEWS:  { host: '10.0.2.2',  port: 7020 },
};

const getFallbackUrl = (key: keyof typeof HOSTS) =>
  getLiveUrl(HOSTS[key].host, HOSTS[key].port);

export const API = {
  AUTH:     `${service('AUTH_SERVICE', getFallbackUrl('AUTH'))}/api/auth`,
  PRODUCTS: `${service('PRODUCT_SERVICE', getFallbackUrl('PRODUCTS'))}/api/products`,
  CART:     `${service('CART_SERVICE', getFallbackUrl('CART'))}/api/cart`,
  WISHLIST: `${service('WISHLIST_SERVICE', getFallbackUrl('WISHLIST'))}/api/wishlist`,
  ORDERS:   `${service('ORDER_SERVICE', getFallbackUrl('ORDERS'))}/api/orders`,
  ADDRESS:  `${service('ADDRESS_SERVICE', getFallbackUrl('ADDRESS'))}/api/address`,
  PINCODE:  `${service('PINCODE_SERVICE', getFallbackUrl('PINCODE'))}/api/pincodes`,
  CAROUSEL: `${service('CAROUSEL_SERVICE', getFallbackUrl('CAROUSEL'))}/api/carousel`,
  TRACKING: `${service('TRACKING_SERVICE', getFallbackUrl('TRACKING'))}/api/tracking`,
  QUERIES:  `${service('QUERY_SERVICE', getFallbackUrl('QUERIES'))}/api/queries`,
  COUPONS:  `${service('COUPON_SERVICE', getFallbackUrl('COUPONS'))}/api/coupons`,
  PAYMENTS: `${service('PAYMENT_SERVICE', getFallbackUrl('PAYMENTS'))}/api/payments`,
  SEARCH:   `${service('SEARCH_SERVICE', getFallbackUrl('SEARCH'))}/api/search`,
  REVIEWS:  `${service('REVIEW_SERVICE', getFallbackUrl('REVIEWS'))}/api/reviews`,
};

export const IMAGE_BASE_URL = `${service('PRODUCT_SERVICE', getFallbackUrl('PRODUCTS'))}`;

export const REVIEW_IMAGE_BASE_URL = `${service('REVIEW_SERVICE', getFallbackUrl('REVIEWS'))}`;

export const formatImageUrl = (url: string | undefined | null): string | undefined => {
  if (!url || typeof url !== 'string') return undefined;
  let fixedUrl = url;
  if (fixedUrl.startsWith('/')) {
    fixedUrl = `${IMAGE_BASE_URL}${fixedUrl}`;
  }
  return fixedUrl;
};

export const formatReviewImageUrl = (url: string | undefined | null): string | undefined => {
  if (!url || typeof url !== 'string') return undefined;
  let fixedUrl = url;
  if (fixedUrl.startsWith('/')) {
    fixedUrl = `${REVIEW_IMAGE_BASE_URL}${fixedUrl}`;
  }
  return fixedUrl;
};

export const getImageUrl = (product: any): string | undefined => {
  const raw = product?.imageUrl || product?.image || product?.images;
  if (Array.isArray(raw)) return formatImageUrl(raw[0]);
  return formatImageUrl(raw);
};

export const PAGINATION = {
  DEFAULT_PAGE: 1,
  DEFAULT_LIMIT: 10,
};
