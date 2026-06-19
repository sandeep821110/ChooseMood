const getLiveUrl = (host: string, port: number) => `http://${host}:${port}`;

// ──────────────────────────────────────────────
// Service Endpoints — update IPs here when they change
// ──────────────────────────────────────────────
const HOSTS = {
  AUTH:     { host: '13.127.56.35',  port: 5000 },
  PRODUCTS: { host: '13.126.106.40', port: 4001 },
  CART:     { host: '13.202.212.9',  port: 8001 },
  WISHLIST: { host: '35.154.96.120', port: 5006 },
  ORDERS:   { host: '3.109.245.86',  port: 7000 },
  ADDRESS:  { host: '35.154.51.162', port: 5015 },
  PINCODE:  { host: '3.109.42.224',  port: 5005 },
  CAROUSEL: { host: '13.233.162.56', port: 5010 },
  TRACKING: { host: '13.234.116.55', port: 2010 },
  QUERIES:  { host: '35.154.148.18', port: 9010 },
  COUPONS:  { host: '13.207.88.75',  port: 5020 },
  PAYMENTS: { host: '10.150.48.83',  port: 8000 },
  SEARCH:   { host: '10.150.48.83',  port: 4010 },
};

export const API = {
  AUTH:     `${getLiveUrl(HOSTS.AUTH.host, HOSTS.AUTH.port)}/api/auth`,
  PRODUCTS: `${getLiveUrl(HOSTS.PRODUCTS.host, HOSTS.PRODUCTS.port)}/api/products`,
  CART:     `${getLiveUrl(HOSTS.CART.host, HOSTS.CART.port)}/api/cart`,
  WISHLIST: `${getLiveUrl(HOSTS.WISHLIST.host, HOSTS.WISHLIST.port)}/api/wishlist`,
  ORDERS:   `${getLiveUrl(HOSTS.ORDERS.host, HOSTS.ORDERS.port)}/api/orders`,
  ADDRESS:  `${getLiveUrl(HOSTS.ADDRESS.host, HOSTS.ADDRESS.port)}/api/address`,
  PINCODE:  `${getLiveUrl(HOSTS.PINCODE.host, HOSTS.PINCODE.port)}/api/pincodes`,
  CAROUSEL: `${getLiveUrl(HOSTS.CAROUSEL.host, HOSTS.CAROUSEL.port)}/api/carousel`,
  TRACKING: `${getLiveUrl(HOSTS.TRACKING.host, HOSTS.TRACKING.port)}/api/tracking`,
  QUERIES:  `${getLiveUrl(HOSTS.QUERIES.host, HOSTS.QUERIES.port)}/api/queries`,
  COUPONS:  `${getLiveUrl(HOSTS.COUPONS.host, HOSTS.COUPONS.port)}/api/coupons`,
  PAYMENTS: `${getLiveUrl(HOSTS.PAYMENTS.host, HOSTS.PAYMENTS.port)}/api/payments`,
  SEARCH:   `${getLiveUrl(HOSTS.SEARCH.host, HOSTS.SEARCH.port)}/api/search`,
};

export const IMAGE_BASE_URL = `${getLiveUrl(HOSTS.PRODUCTS.host, HOSTS.PRODUCTS.port)}`;

export const formatImageUrl = (url: string | undefined | null): string | undefined => {
  if (!url || typeof url !== 'string') return undefined;
  let fixedUrl = url;
  if (fixedUrl.startsWith('/')) {
    fixedUrl = `${IMAGE_BASE_URL}${fixedUrl}`;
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
