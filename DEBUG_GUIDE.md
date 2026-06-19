# CartScreen & WishlistScreen Debug Guide

## Quick Start - Check Console Logs

### 1. **Initial Load Logs** (when screen opens)
Look for these in order:
```
===== CART SCREEN RENDER =====
[CART] Items count: X
[CART] Loading: true/false
[CART] Component mounted - initial fetch
[CART THUNK] Fetching from: http://10.0.2.2:5002/api/cart
[CART THUNK] API Response: {...}
```

### 2. **API Response Structure Check**
When you see: `[CART THUNK] API Response: {...}`

**What to look for:**
- Is the response an object or array?
- Where is the items data? Check if it's in:
  - `res.data.items` ✅ ← Most common
  - `res.data.cart.items` ← Possible
  - `res.data.data.items` ← Possible
  - `res.data` (is it an array?) ← Possible
  - `res.data.data` (is it an array?) ← Possible

**Expected log:** Should see one of:
```
[CART THUNK] Found items in res.data.items, count: X
[CART THUNK] Found items in res.data.cart.items, count: X
[CART THUNK] Found array in res.data.data, count: X
```

### 3. **Redux State Update**
When you see:
```
[CART REDUCER] Pending - fetching cart...
[CART REDUCER] Fulfilled - items count: X
```

**What to check:**
- Is `items count` > 0?
- If count is 0, the API returned empty or the data structure doesn't match

### 4. **Component Render with Data**
When you see:
```
===== CART SCREEN RENDER =====
[CART] Items count: X
[CART] First item structure:
  - _id: abc123
  - productId exists: true
  - productId._id: product123
  - productId.name: Product Name
  - productId.price: 99.99
```

**This means:**
✅ Data is successfully loaded and has the correct structure

### 5. **Individual Item Rendering**
When items render, you'll see:
```
--- RENDERING CART ITEM ---
[CART-RENDER] Item structure:
  - _id: ...
  - quantity: ...
  - productId type: object
  - productId value: {...}
[CART-RENDER] Product data:
  - _id: product123
  - name: T-Shirt
  - price: 29.99
  - imageUrl: http://...
[CART-RENDER] ✅ Item ready to render: {productId, productName, productPrice}
```

## Common Issues & Solutions

### Issue 1: "Showing empty state" (No items displayed)
**Log you'll see:**
```
[CART] Items count: 0
[CART] Showing empty state
```

**Causes to check:**
1. **API not returning data**
   - Look for: `[CART THUNK] API Response: {...}`
   - Check if response has any data
   - Look for errors: `[CART THUNK] Error:`

2. **Data structure mismatch**
   - Look for: `[CART THUNK] No recognized data structure found`
   - This means response doesn't match any known structure
   - Check what the actual response looks like

3. **API connection error**
   - Look for: `[CART THUNK] Error: Network Error` or similar
   - Check if backend is running on correct port (5002)
   - Verify API_BASE_URL in cartSlice.ts

### Issue 2: "No product found" during render
**Log you'll see:**
```
--- RENDERING CART ITEM ---
[CART-RENDER] Item structure:
  - productId type: undefined
[CART-RENDER] ❌ No productId field on item
```

**Causes:**
- Backend returning incomplete item structure
- Items don't have `productId` field
- `productId` field is null/undefined

**Fix:**
- Check backend to ensure items include productId with product details

### Issue 3: "No ID on product object"
**Log you'll see:**
```
[CART-RENDER] Product data:
  - _id: undefined
  - id: undefined
[CART-RENDER] ❌ No ID on product object
```

**Causes:**
- Product object missing `_id` or `id` field
- Backend not returning product IDs

**Fix:**
- Ensure backend product objects have `_id` field

## What Should Happen (Happy Path)

```
1. User opens CartScreen
   ↓
2. [CART] Component mounted - initial fetch
   ↓
3. [CART THUNK] Fetching from API...
   ↓
4. [CART THUNK] API Response received
   ↓
5. [CART THUNK] Found items in res.data.items, count: 2
   ↓
6. [CART REDUCER] Fulfilled - items count: 2
   ↓
7. ===== CART SCREEN RENDER =====
   [CART] Items count: 2
   ↓
8. --- RENDERING CART ITEM ---
   [CART-RENDER] ✅ Item ready to render
   (repeated for each item)
   ↓
9. Items appear on screen ✅
```

## API Port Configuration

**Current Settings:**
- Android: `http://10.0.2.2:5002/api/cart`
- iOS/Web: `http://localhost:5002/api/cart`

**If backend is on different port:**
- Edit `redux/cartSlice.ts` line 5-7
- Edit `redux/wishlistSlice.ts` line 5-7

## Testing the API Directly

**Using curl (PowerShell):**
```powershell
# Get cart items
curl -X GET http://localhost:5002/api/cart

# Get wishlist items  
curl -X GET http://localhost:5006/api/wishlist
```

**Expected response format (Cart):**
```json
{
  "items": [
    {
      "_id": "cart-item-id",
      "productId": {
        "_id": "product-id",
        "name": "Product Name",
        "price": 99.99,
        "imageUrl": "http://..."
      },
      "quantity": 1
    }
  ]
}
```

## Still Not Working?

1. **Share the console logs** starting from `===== CART SCREEN RENDER =====`
2. **Share the API response** from `[CART THUNK] API Response:`
3. **Check backend logs** to see what data is being sent
4. **Verify ports** - make sure backend is running on correct port

