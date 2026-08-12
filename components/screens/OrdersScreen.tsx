import { Text, View, SafeAreaView, FlatList, ActivityIndicator, TouchableOpacity, ScrollView, Modal, Alert, Platform } from 'react-native'
import React, { useCallback, useState, useEffect } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { RootState, AppDispatch } from '../../redux/store'
import { fetchOrders, cancelOrder, Order } from '../../redux/orderSlice'
import { fetchMyReviews } from '../../redux/reviewSlice'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useFocusEffect, useNavigation } from '@react-navigation/native'
import api from '../utils/api'
import { API } from '../utils/config'
import { generatePDF } from 'react-native-html-to-pdf'
import Share from 'react-native-share'
import { formatPrice } from '../utils/price'
import Header from '../Header'

const STATUS_STEPS = ['Pending', 'Confirmed', 'Shipped', 'Delivered'];

const TRACKING_LABELS = {
  order_placed: 'Placed', order_confirmed: 'Confirmed', processing: 'Processing',
  packed: 'Packed', shipped: 'Shipped', out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered', cancelled: 'Cancelled', returned: 'Returned',
};

const getTrackingStatusColor = (status: string) => {
  const map = {
    order_placed: 'text-rose-500 bg-rose-100',
    order_confirmed: 'text-pink-600 bg-pink-100',
    processing: 'text-yellow-600 bg-yellow-100',
    packed: 'text-pink-600 bg-pink-100',
    shipped: 'text-orange-600 bg-orange-100',
    out_for_delivery: 'text-pink-600 bg-pink-100',
    delivered: 'text-emerald-600 bg-emerald-100',
    cancelled: 'text-red-600 bg-red-100',
    returned: 'text-gray-600 bg-gray-100',
  };
  return map[status] || 'text-gray-600 bg-gray-100';
};

const getTrackingStatusIcon = (status: string) => {
  const map = {
    order_placed: 'document-text', order_confirmed: 'checkmark-done', processing: 'hourglass',
    packed: 'cube', shipped: 'airplane', out_for_delivery: 'bicycle',
    delivered: 'checkmark-circle', cancelled: 'close-circle', returned: 'return-down-back',
  };
  return map[status] || 'ellipse';
};

const OrdersScreen = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigation = useNavigation<any>();
  const { orders, loading, error } = useSelector((state: RootState) => state.orders);
  const myReviews = useSelector((state: RootState) => state.reviews.myReviews);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [trackingMap, setTrackingMap] = useState<Record<string, any>>({});
  const [selectedTracking, setSelectedTracking] = useState<any>(null);
  const [trackingModalVisible, setTrackingModalVisible] = useState(false);

  useFocusEffect(
    useCallback(() => {
      dispatch(fetchOrders());
      dispatch(fetchMyReviews());
    }, [dispatch])
  );

  useEffect(() => {
    if (orders.length > 0) {
      (async () => {
        const map: Record<string, any> = {};
        const results = await Promise.allSettled(
          orders.map(order =>
            api.get(`${API.TRACKING}/by-order/${encodeURIComponent(order.orderNumber || order._id)}`)
              .then(r => r.data?.data)
              .catch(() => null)
          )
        );
        results.forEach((result, i) => {
          if (result.status === 'fulfilled' && result.value) {
            map[orders[i]._id] = result.value;
          }
        });
        setTrackingMap(map);
      })();
    }
  }, [orders]);

  const getStatusColor = (status: string) => {
    const s = status?.toLowerCase() || '';
    if (s.includes('deliver')) return 'text-emerald-600 bg-emerald-100';
    if (s.includes('confirm')) return 'text-rose-500 bg-rose-100';
    if (s.includes('shipp')) return 'text-pink-600 bg-pink-100';
    if (s.includes('pend')) return 'text-amber-600 bg-amber-100';
    if (s.includes('cancel')) return 'text-red-600 bg-red-100';
    return 'text-gray-600 bg-gray-100';
  };

  const getStatusIcon = (status: string) => {
    const s = status?.toLowerCase() || '';
    if (s.includes('deliver')) return 'checkmark-circle';
    if (s.includes('confirm')) return 'checkmark-done';
    if (s.includes('shipp')) return 'cube';
    if (s.includes('pend')) return 'time';
    if (s.includes('cancel')) return 'close-circle';
    return 'ellipse';
  };

  const getPaymentStatusColor = (status: string) => {
    const s = status?.toLowerCase();
    if (s === 'paid' || s === 'completed' || s === 'success') return 'text-emerald-600 bg-emerald-50 border-emerald-100';
    if (s === 'pending' || s === 'awaiting') return 'text-amber-600 bg-amber-50 border-amber-100';
    if (s === 'failed' || s === 'rejected') return 'text-rose-600 bg-rose-50 border-rose-100';
    return 'text-slate-600 bg-slate-50 border-slate-100';
  };

  const handleCancelOrder = (orderId: string) => {
    Alert.alert('Cancel Order', 'Are you sure you want to cancel this order?', [
      { text: 'No', style: 'cancel' },
      { text: 'Yes, Cancel', style: 'destructive', onPress: () => dispatch(cancelOrder(orderId)) },
    ]);
  };

  const openTrackingModal = (tracking: any) => {
    setSelectedTracking(tracking);
    setTrackingModalVisible(true);
  };

  const openDetails = (order: Order) => {
    setSelectedOrder(order);
    setModalVisible(true);
  };

  const getExistingReview = (productId: string) =>
    myReviews.find((r: any) => String(r.productId) === String(productId)) || null;

  const openWriteReview = (product: any) => {
    const existing = getExistingReview(product.productId);
    navigation.navigate('WriteReview', {
      productId: product.productId,
      productName: product.name,
      productImage: Array.isArray(product.image) ? product.image[0] : product.image,
      orderId: null,
      existingReview: existing || null,
    });
  };

  const buildInvoiceHTML = (order: Order): string => {
    const itemsHtml = order.items.map((item: any) => `
      <tr>
        <td>${item.name}</td>
        <td style="text-align:center">${item.quantity}</td>
        <td style="text-align:right">₹${item.price * item.quantity}</td>
      </tr>
    `).join('')
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          * { margin:0; padding:0; box-sizing:border-box; }
          body { font-family:'Helvetica','Arial',sans-serif; color:#1F2937; padding:40px; }
          .header { text-align:center; margin-bottom:30px; }
          .header h1 { font-size:28px; font-weight:900; color:#111827; letter-spacing:2px; }
          .header p { color:#6B7280; font-size:13px; margin-top:4px; }
          .divider { border:none; border-top:2px solid #E5E7EB; margin:20px 0; }
          .info-row { display:flex; justify-content:space-between; margin-bottom:6px; }
          .info-label { color:#9CA3AF; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1px; }
          .info-value { color:#1F2937; font-size:14px; font-weight:700; }
          table { width:100%; border-collapse:collapse; margin:20px 0; }
          th { background:#111827; color:white; font-size:10px; font-weight:900; text-transform:uppercase; letter-spacing:1px; padding:12px 16px; text-align:left; }
          th:last-child { text-align:right; } th:nth-child(2) { text-align:center; }
          td { padding:12px 16px; border-bottom:1px solid #F3F4F6; font-size:13px; color:#1F2937; }
          td:last-child { text-align:right; font-weight:900; } td:nth-child(2) { text-align:center; }
          .totals { margin-top:20px; border-top:2px solid #E5E7EB; padding-top:16px; }
          .total-row { display:flex; justify-content:space-between; margin-bottom:8px; }
          .total-row .label { color:#6B7280; font-size:14px; font-weight:600; }
          .total-row .value { color:#1F2937; font-size:14px; font-weight:700; }
          .grand-total { display:flex; justify-content:space-between; margin-top:12px; padding-top:12px; border-top:2px solid #D1D5DB; }
          .grand-total .label { font-size:18px; font-weight:900; color:#111827; }
          .grand-total .value { font-size:22px; font-weight:900; color:#7C3AED; }
          .footer { text-align:center; margin-top:40px; color:#9CA3AF; font-size:12px; }
        </style>
      </head>
      <body>
        <div class="header"><h1>TAX INVOICE</h1><p>#${order.orderNumber || order.orderId || order._id.slice(-8).toUpperCase()}</p></div>
        <hr class="divider"/>
        <div class="info-row"><span class="info-label">Order Number</span><span class="info-value">#${order.orderNumber || order.orderId || ''}</span></div>
        <div class="info-row"><span class="info-label">Date</span><span class="info-value">${new Date(order.createdAt).toLocaleDateString('en-IN', { day:'numeric', month:'long', year:'numeric' })}</span></div>
        <div class="info-row"><span class="info-label">Payment</span><span class="info-value">${(order.paymentMethod || order.paymentStatus || '').toUpperCase()}</span></div>
        <table><thead><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead><tbody>${itemsHtml}</tbody></table>
        <div class="totals">
          <div class="total-row"><span class="label">Subtotal</span><span class="value">₹${formatPrice(order.itemsPrice || order.items.reduce((s: number, i: any) => s + i.price * i.quantity, 0))}</span></div>
          <div class="total-row"><span class="label">Shipping</span><span class="value">${order.shippingPrice === 0 || order.shippingPrice == null ? 'FREE' : '₹' + formatPrice(order.shippingPrice)}</span></div>
          ${(order.couponDiscount || 0) > 0 ? `<div class="total-row"><span class="label">${order.couponCode ? `Coupon (${order.couponCode})` : 'Discount'}</span><span class="value" style="color:#059669;">-₹${formatPrice(Number(order.couponDiscount) || 0)}</span></div>` : ''}
        </div>
        <div class="grand-total"><span class="label">Total</span><span class="value">₹${order.totalAmount}</span></div>
        <div class="footer">Thank you for your purchase!</div>
      </body>
      </html>
    `
  }

  const handleDownloadInvoice = async (order: Order) => {
    try {
      const html = buildInvoiceHTML(order)
      const fileName = `Invoice_${order.orderNumber || order.orderId || 'order'}`
      const pdf = await generatePDF({ html, fileName, directory: 'Documents' })
      const filePath = Platform.OS === 'android' ? `file://${pdf.filePath}` : pdf.filePath
      await Share.open({
        title: 'Download Invoice',
        message: 'Here is your invoice',
        url: filePath,
        type: 'application/pdf',
        filename: `${fileName}.pdf`,
        subject: `Invoice #${order.orderNumber || ''}`,
      })
    } catch (err: any) {
      if (err?.message !== 'User did not share') {
        Alert.alert('Download Failed', err?.message || 'Could not share PDF')
      }
    }
  }

  const currentStatusIndex = (status: string) => {
    const idx = STATUS_STEPS.indexOf(status);
    return idx >= 0 ? idx : -1;
  };

  const renderOrderItem = ({ item }: { item: Order }) => {
    const totalItems = item.items.reduce((sum, p) => sum + p.quantity, 0);
    const tracking = trackingMap[item._id];
    return (
      <View style={tw`bg-white p-5 rounded-[32px] mb-4 shadow-sm border border-gray-100`}>
        <View style={tw`flex-row justify-between items-start mb-4 pb-4 border-b border-gray-50`}>
          <View style={tw`flex-1 mr-3`}>
            <Text style={tw`text-gray-400 text-[10px] font-black uppercase tracking-tighter`}>Order Number</Text>
            <Text style={tw`text-gray-900 font-bold text-xs`}>#{item.orderNumber || item.orderId || `ORD${item._id.slice(-8).toUpperCase()}`}</Text>
            <Text style={tw`text-gray-400 text-[10px] font-medium mt-1`}>{new Date(item.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}</Text>
          </View>
          <View style={tw`items-end gap-1.5`}>
            <View style={tw`px-3 py-1 rounded-full flex-row items-center ${getStatusColor(item.status).split(' ')[1]}`}>
              <Icon name={getStatusIcon(item.status)} size={10} color={getStatusColor(item.status).split(' ')[0].replace('text-', '')} />
              <Text style={tw`ml-1 text-[9px] font-black uppercase ${getStatusColor(item.status).split(' ')[0]}`}>{item.status}</Text>
            </View>
            <View style={tw`px-3 py-1 rounded-full border ${getPaymentStatusColor(item.paymentStatus).split(' ')[1]} ${getPaymentStatusColor(item.paymentStatus).split(' ')[2]}`}>
              <Text style={tw`text-[9px] font-black uppercase ${getPaymentStatusColor(item.paymentStatus).split(' ')[0]}`}>{item.paymentStatus || 'Pending'}</Text>
            </View>
          </View>
        </View>

        {item.items.slice(0, 2).map((prod, index) => {
          const alreadyReviewed = !!getExistingReview(prod.productId);
          const isDelivered = String(item.status || '').toLowerCase().includes('deliver');
          return (
            <View key={index} style={tw`flex-row items-center mb-3`}>
              <View style={tw`w-12 h-12 bg-gray-50 rounded-2xl items-center justify-center mr-4 border border-gray-100`}>
                <Icon name="cube-outline" size={20} color="#7C3AED" />
              </View>
              <View style={tw`flex-1`}>
                <Text style={tw`text-gray-900 font-black text-sm`} numberOfLines={1}>{prod.name}</Text>
                <Text style={tw`text-gray-400 text-xs font-bold`}>Qty: {prod.quantity} • ₹{prod.price}</Text>
                {isDelivered && (
                  <TouchableOpacity
                    onPress={() => openWriteReview(prod)}
                    style={tw`mt-1 self-start flex-row items-center`}
                  >
                    <Icon name={alreadyReviewed ? 'create-outline' : 'star-outline'} size={13} color="#7C3AED" />
                    <Text style={tw`text-rose-500 text-[11px] font-black ml-1`}>
                      {alreadyReviewed ? 'Edit Review' : 'Rate & Review'}
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
          );
        })}

        {item.items.length > 2 && (
          <Text style={tw`text-gray-400 text-[10px] font-bold mb-3`}>+ {item.items.length - 2} more items</Text>
        )}

        <View style={tw`flex-row justify-between items-center mt-2 pt-3 border-t border-gray-50`}>
          <View>
            <Text style={tw`text-gray-400 text-[10px] font-black uppercase`}>Total ({totalItems} items)</Text>
            <Text style={tw`text-xl font-black text-gray-900`}>₹{item.totalAmount}</Text>
            <View style={tw`flex-row items-center mt-0.5`}>
              {item.shippingPrice === 0 || item.shippingPrice == null ? (
                <Text style={tw`text-emerald-600 text-[10px] font-black`}>FREE Delivery</Text>
              ) : (
                <Text style={tw`text-gray-400 text-[10px] font-medium`}>Delivery: ₹{formatPrice(item.shippingPrice)}</Text>
              )}
            </View>
          </View>
          <TouchableOpacity
            onPress={() => openDetails(item)}
            style={tw`bg-gray-900 px-5 py-2.5 rounded-2xl shadow-md flex-row items-center`}
          >
            <Text style={tw`text-white font-black text-xs uppercase mr-1`}>Details</Text>
            <Icon name="chevron-forward" size={12} color="white" />
          </TouchableOpacity>
        </View>

        <View style={tw`flex-row mt-3 gap-2`}>
          <TouchableOpacity
            onPress={() => handleDownloadInvoice(item)}
            style={tw`flex-1 bg-white border border-gray-200 rounded-2xl py-2.5 flex-row items-center justify-center`}
          >
            <Icon name="download-outline" size={14} color="#1F2937" />
            <Text style={tw`text-gray-900 font-black text-[10px] uppercase ml-1`}>Invoice</Text>
          </TouchableOpacity>
          {(item.status === 'Pending' || item.status === 'pending') && (
            <TouchableOpacity
              onPress={() => handleCancelOrder(item._id)}
              style={tw`flex-1 bg-red-50 border border-red-200 rounded-2xl py-2.5 flex-row items-center justify-center`}
            >
              <Icon name="close-circle-outline" size={14} color="#DC2626" />
              <Text style={tw`text-red-600 font-black text-[10px] uppercase ml-1`}>Cancel</Text>
            </TouchableOpacity>
          )}
        </View>

        {tracking && (
          <TouchableOpacity
            onPress={() => openTrackingModal(tracking)}
            style={tw`mt-3 bg-emerald-50 border border-emerald-200 px-4 py-2.5 rounded-2xl flex-row items-center`}
          >
            <Icon name="cube" size={16} color="#059669" />
            <Text style={tw`text-emerald-700 font-black text-xs uppercase ml-2 flex-1`}>{tracking.trackingNumber}</Text>
            <Icon name="chevron-forward" size={14} color="#059669" />
          </TouchableOpacity>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={tw`flex-1 bg-gray-50`}>
      <Header
        title="My Orders"
        subtitle={`${orders.length} order${orders.length !== 1 ? 's' : ''} total`}
        showBack
        onBack={() => { if (navigation.canGoBack()) { navigation.goBack(); } else { navigation.navigate('Main'); } }}
        style={{ paddingTop: 40, paddingBottom: 28 }}
        rightElement={loading ? <ActivityIndicator size="small" color="#7C3AED" /> : undefined}
      />

      {loading && orders.length === 0 ? (
        <View style={tw`flex-1 justify-center items-center`}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      ) : error ? (
        <View style={tw`flex-1 justify-center items-center px-6`}>
          <View style={tw`bg-red-50 w-16 h-16 rounded-2xl items-center justify-center mb-4`}>
            <Icon name="cloud-offline-outline" size={32} color="#EF4444" />
          </View>
          <Text style={tw`text-red-500 text-sm font-bold text-center mb-4`}>{error}</Text>
          <TouchableOpacity onPress={() => dispatch(fetchOrders())} style={tw`bg-rose-500 px-8 py-3 rounded-xl shadow-md shadow-rose-500/30`}>
            <Text style={tw`text-white font-bold text-sm`}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : orders.length === 0 ? (
        <View style={tw`flex-1 justify-center items-center p-10`}>
          <View style={tw`bg-white p-8 rounded-[40px] shadow-sm items-center w-full`}>
            <Icon name="receipt-outline" size={80} color="#D1D5DB" />
            <Text style={tw`text-xl font-black text-gray-900 mt-4`}>No Orders Yet</Text>
            <Text style={tw`text-gray-400 text-center mt-2 font-medium`}>Looks like you haven't made your first purchase yet.</Text>
          </View>
        </View>
      ) : (
        <FlatList
          data={orders}
          renderItem={renderOrderItem}
          keyExtractor={(item) => item._id}
          contentContainerStyle={tw`p-6 pb-8`}
          showsVerticalScrollIndicator={false}
          onRefresh={() => dispatch(fetchOrders())}
          refreshing={loading}
        />
      )}

      {/* Order Details Modal */}
      <Modal visible={modalVisible} animationType="slide" transparent={true}>
        <View style={tw`flex-1 bg-black/50 justify-end`}>
          <View style={tw`bg-white rounded-t-[40px] pt-8 pb-6 px-6 h-[92%]`}>
            <View style={tw`flex-row justify-between items-center mb-6`}>
              <Text style={tw`text-2xl font-black text-gray-900`}>Order Details</Text>
              <TouchableOpacity onPress={() => setModalVisible(false)} style={tw`w-9 h-9 bg-gray-100 rounded-full items-center justify-center`}>
                <Icon name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {selectedOrder && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Order ID + Date */}
                <View style={tw`bg-gray-50 rounded-[24px] p-5 mb-5`}>
                  <View style={tw`flex-row justify-between items-center`}>
                    <View>
                      <Text style={tw`text-gray-400 text-[9px] font-black uppercase tracking-wider mb-1`}>Order Number</Text>
                      <Text style={tw`text-gray-900 font-black text-base`}>#{selectedOrder.orderNumber || selectedOrder.orderId || selectedOrder._id.toUpperCase()}</Text>
                    </View>
                    <View style={tw`items-end`}>
                      <Text style={tw`text-gray-400 text-[9px] font-black uppercase tracking-wider mb-1`}>Placed on</Text>
                      <Text style={tw`text-gray-900 font-bold text-sm`}>{new Date(selectedOrder.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
                      <Text style={tw`text-gray-400 text-[10px] font-medium`}>{new Date(selectedOrder.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</Text>
                    </View>
                  </View>
                </View>

                {/* Status Timeline */}
                <View style={tw`mb-5`}>
                  <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-3`}>Order Progress</Text>
                  <View style={tw`bg-gray-50 rounded-[24px] p-5`}>
                    {STATUS_STEPS.map((step, idx) => {
                      const currentIdx = currentStatusIndex(selectedOrder.status);
                      const isCompleted = idx <= currentIdx;
                      const isCurrent = idx === currentIdx;
                      return (
                        <View key={step} style={tw`flex-row items-center ${idx < STATUS_STEPS.length - 1 ? 'mb-4' : ''}`}>
                          <View style={tw`items-center mr-3`}>
                            <View style={tw`w-8 h-8 rounded-full items-center justify-center ${isCompleted ? 'bg-rose-500' : 'bg-gray-200'}`}>
                              {isCompleted ? (
                                <Icon name="checkmark" size={16} color="white" />
                              ) : (
                                <View style={tw`w-3 h-3 rounded-full bg-gray-300`} />
                              )}
                            </View>
                            {idx < STATUS_STEPS.length - 1 && (
                              <View style={tw`w-0.5 h-6 ${isCompleted && idx < STATUS_STEPS.length - 1 ? 'bg-rose-500' : 'bg-gray-200'}`} />
                            )}
                          </View>
                          <View>
                            <Text style={tw`font-black text-sm ${isCurrent ? 'text-rose-500' : isCompleted ? 'text-gray-900' : 'text-gray-400'}`}>{step}</Text>
                            {isCurrent && (
                              <Text style={tw`text-rose-500 text-[10px] font-bold`}>Current</Text>
                            )}
                          </View>
                        </View>
                      );
                    })}
                    {selectedOrder.status === 'Cancelled' && (
                      <View style={tw`flex-row items-center mt-2`}>
                        <View style={tw`items-center mr-3`}>
                          <View style={tw`w-8 h-8 rounded-full items-center justify-center bg-red-500`}>
                            <Icon name="close" size={16} color="white" />
                          </View>
                        </View>
                        <Text style={tw`font-black text-sm text-red-600`}>Cancelled</Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Tracking Info */}
                {trackingMap[selectedOrder._id] && (
                  <View style={tw`mb-5`}>
                    <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-3`}>Tracking</Text>
                    <TouchableOpacity
                      onPress={() => { setModalVisible(false); openTrackingModal(trackingMap[selectedOrder._id]); }}
                      style={tw`bg-emerald-50 border border-emerald-200 rounded-[24px] p-5 flex-row items-center`}
                    >
                      <View style={tw`w-10 h-10 bg-emerald-100 rounded-full items-center justify-center mr-3`}>
                        <Icon name="cube" size={20} color="#059669" />
                      </View>
                      <View style={tw`flex-1`}>
                        <Text style={tw`text-emerald-700 font-black text-sm`}>{trackingMap[selectedOrder._id].trackingNumber}</Text>
                        <Text style={tw`text-emerald-600 text-xs font-bold`}>Tap to view full tracking</Text>
                      </View>
                      <Icon name="chevron-forward" size={18} color="#059669" />
                    </TouchableOpacity>
                  </View>
                )}

                {/* All Items */}
                <View style={tw`mb-5`}>
                  <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-3`}>Items ({selectedOrder.items.length})</Text>
                  <View style={tw`bg-gray-50 rounded-[24px] p-5`}>
                    {selectedOrder.items.map((prod, idx) => {
                      const alreadyReviewed = !!getExistingReview(prod.productId);
                      const isDelivered = String(selectedOrder.status || '').toLowerCase().includes('deliver');
                      return (
                        <View key={idx} style={tw`flex-row justify-between items-center mb-4 last:mb-0`}>
                          <View style={tw`flex-1 mr-4`}>
                            <Text style={tw`text-gray-900 font-black text-sm`}>{prod.name}</Text>
                            <Text style={tw`text-gray-400 text-xs font-bold`}>Qty: {prod.quantity} × ₹{prod.price}</Text>
                            {isDelivered && (
                              <TouchableOpacity
                                onPress={() => { setModalVisible(false); openWriteReview(prod); }}
                                style={tw`mt-1 self-start flex-row items-center`}
                              >
                                <Icon name={alreadyReviewed ? 'create-outline' : 'star-outline'} size={12} color="#7C3AED" />
                                <Text style={tw`text-rose-500 text-[10px] font-black ml-1`}>
                                  {alreadyReviewed ? 'Edit Review' : 'Rate & Review'}
                                </Text>
                              </TouchableOpacity>
                            )}
                          </View>
                          <Text style={tw`text-gray-900 font-black`}>₹{prod.quantity * prod.price}</Text>
                        </View>
                      );
                    })}

                    <View style={tw`border-t border-gray-100 pt-3 mt-2`}>
                      <View style={tw`flex-row justify-between items-center mb-2`}>
                        <Text style={tw`text-gray-500 font-bold text-sm`}>Items Subtotal</Text>
                        <Text style={tw`text-gray-900 font-black`}>₹{formatPrice(selectedOrder.itemsPrice ?? selectedOrder.items.reduce((s, i) => s + i.price * i.quantity, 0))}</Text>
                      </View>

                      <View style={tw`flex-row justify-between items-center mb-2`}>
                        <Text style={tw`text-gray-500 font-bold text-sm`}>Shipping</Text>
                        {selectedOrder.shippingPrice === 0 || selectedOrder.shippingPrice == null ? (
                          <Text style={tw`text-emerald-600 font-black text-sm`}>FREE</Text>
                        ) : (
                          <Text style={tw`text-gray-900 font-black`}>₹{formatPrice(selectedOrder.shippingPrice)}</Text>
                        )}
                      </View>

                      {selectedOrder.couponCode && (selectedOrder.couponDiscount ?? 0) > 0 && (
                        <View style={tw`flex-row justify-between items-center mb-2`}>
                          <Text style={tw`text-gray-500 font-bold text-sm`}>Coupon ({selectedOrder.couponCode})</Text>
                          <Text style={tw`text-emerald-600 font-black`}>-₹{formatPrice(Number(selectedOrder.couponDiscount) || 0)}</Text>
                        </View>
                      )}

                      <View style={tw`border-t border-gray-200 pt-3 mt-1 flex-row justify-between items-center`}>
                        <Text style={tw`text-gray-900 font-black text-base`}>Total Amount</Text>
                        <Text style={tw`text-rose-500 font-black text-xl`}>₹{selectedOrder.totalAmount}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Shipping Address */}
                <View style={tw`mb-5`}>
                  <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-3`}>Shipping Address</Text>
                  <View style={tw`bg-gray-50 rounded-[24px] p-5 border border-gray-100`}>
                    <View style={tw`flex-row items-center mb-3`}>
                      <View style={tw`w-9 h-9 bg-rose-100 rounded-full items-center justify-center mr-3`}>
                        <Icon name="person-outline" size={16} color="#7C3AED" />
                      </View>
                      <Text style={tw`text-gray-900 font-black text-base flex-1`}>{selectedOrder.shippingAddress?.fullName}</Text>
                    </View>
                    <View style={tw`ml-12`}>
                      <View style={tw`flex-row items-start mb-1.5`}>
                        <Icon name="location-outline" size={14} color="#9CA3AF" style={tw`mr-2 mt-0.5`} />
                        <Text style={tw`text-gray-600 text-sm flex-1`}>
                          {selectedOrder.shippingAddress?.addressLine1}
                          {selectedOrder.shippingAddress?.addressLine2 ? `, ${selectedOrder.shippingAddress.addressLine2}` : ''}
                        </Text>
                      </View>
                      <View style={tw`flex-row items-start mb-1.5`}>
                        <Icon name="map-outline" size={14} color="#9CA3AF" style={tw`mr-2 mt-0.5`} />
                        <Text style={tw`text-gray-600 text-sm flex-1`}>
                          {selectedOrder.shippingAddress?.city}
                          {selectedOrder.shippingAddress?.state ? `, ${selectedOrder.shippingAddress.state}` : ''} — {selectedOrder.shippingAddress?.pincode}
                        </Text>
                      </View>
                      <View style={tw`flex-row items-center`}>
                        <Icon name="call-outline" size={14} color="#9CA3AF" style={tw`mr-2`} />
                        <Text style={tw`text-gray-900 font-bold text-sm`}>{selectedOrder.shippingAddress?.phoneNumber}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Payment Details */}
                <View style={tw`mb-6`}>
                  <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-3`}>Payment Details</Text>
                  <View style={tw`rounded-[24px] p-5 border ${selectedOrder.paymentStatus?.toLowerCase() === 'paid' || selectedOrder.paymentStatus?.toLowerCase() === 'completed' ? 'bg-emerald-50 border-emerald-100' : 'bg-amber-50 border-amber-100'} flex-row items-center justify-between`}>
                    <View style={tw`flex-row items-center flex-1`}>
                      <View style={tw`w-10 h-10 rounded-full items-center justify-center mr-3 ${selectedOrder.paymentStatus?.toLowerCase() === 'paid' || selectedOrder.paymentStatus?.toLowerCase() === 'completed' ? 'bg-emerald-100' : 'bg-amber-100'}`}>
                        <Icon name={selectedOrder.paymentStatus?.toLowerCase() === 'paid' || selectedOrder.paymentStatus?.toLowerCase() === 'completed' ? 'shield-checkmark' : 'time'} size={20} color={selectedOrder.paymentStatus?.toLowerCase() === 'paid' || selectedOrder.paymentStatus?.toLowerCase() === 'completed' ? '#059669' : '#D97706'} />
                      </View>
                      <View>
                        <Text style={tw`font-black text-sm uppercase ${selectedOrder.paymentStatus?.toLowerCase() === 'paid' || selectedOrder.paymentStatus?.toLowerCase() === 'completed' ? 'text-emerald-700' : 'text-amber-700'}`}>{selectedOrder.paymentStatus || 'Pending'}</Text>
                        <Text style={tw`text-gray-400 text-[10px] font-medium`}>Amount Paid: ₹{selectedOrder.totalAmount}</Text>
                      </View>
                    </View>
                  </View>
                </View>

                {/* Invoice */}
                <View style={tw`mb-4`}>
                  <TouchableOpacity
                    onPress={() => {
                      setModalVisible(false);
                      navigation.navigate('Invoice', { orderId: selectedOrder._id });
                    }}
                    style={tw`bg-gray-900 border border-gray-200 p-4 rounded-3xl items-center flex-row justify-center`}
                  >
                    <Icon name="document-text-outline" size={18} color="white" />
                    <Text style={tw`text-white font-black text-sm uppercase ml-2`}>View Invoice</Text>
                  </TouchableOpacity>
                </View>

                {/* Cancel / Close */}
                {selectedOrder.status === 'Pending' && (
                  <TouchableOpacity
                    onPress={() => { handleCancelOrder(selectedOrder._id); setModalVisible(false); }}
                    style={tw`bg-red-50 border border-red-200 p-4 rounded-3xl mb-3 items-center flex-row justify-center`}
                  >
                    <Icon name="close-circle-outline" size={18} color="#DC2626" />
                    <Text style={tw`text-red-600 font-black text-sm uppercase ml-2`}>Cancel Order</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  onPress={() => setModalVisible(false)}
                  style={tw`bg-gray-900 p-4 rounded-3xl mb-2 items-center`}
                >
                  <Text style={tw`text-white font-black uppercase tracking-widest text-sm`}>Close Details</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>

      {/* Tracking Detail Modal */}
      <Modal visible={trackingModalVisible} animationType="slide" transparent={true}>
        <View style={tw`flex-1 bg-black/50 justify-end`}>
          <View style={tw`bg-white rounded-t-[40px] pt-8 pb-6 px-6 h-[92%]`}>
            <View style={tw`flex-row justify-between items-center mb-6`}>
              <View>
                <Text style={tw`text-2xl font-black text-gray-900`}>Order Tracking</Text>
                {selectedTracking && (
                  <Text style={tw`text-emerald-600 font-bold text-sm mt-0.5`}>{selectedTracking.trackingNumber}</Text>
                )}
              </View>
              <TouchableOpacity onPress={() => setTrackingModalVisible(false)} style={tw`w-9 h-9 bg-gray-100 rounded-full items-center justify-center`}>
                <Icon name="close" size={22} color="#6B7280" />
              </TouchableOpacity>
            </View>

            {selectedTracking && (
              <ScrollView showsVerticalScrollIndicator={false}>
                {/* Current Status */}
                <View style={tw`bg-gray-50 rounded-[24px] p-5 mb-5`}>
                  <View style={tw`flex-row justify-between items-center mb-1`}>
                    <Text style={tw`text-gray-400 text-[10px] font-black uppercase tracking-wider`}>Current Status</Text>
                    <View style={tw`px-3 py-1 rounded-full flex-row items-center ${getTrackingStatusColor(selectedTracking.status).split(' ')[1]}`}>
                      <Icon name={getTrackingStatusIcon(selectedTracking.status)} size={12} color={getTrackingStatusColor(selectedTracking.status).split(' ')[0].replace('text-', '')} />
                      <Text style={tw`ml-1 text-[10px] font-black uppercase ${getTrackingStatusColor(selectedTracking.status).split(' ')[0]}`}>
                        {TRACKING_LABELS[selectedTracking.status] || selectedTracking.status}
                      </Text>
                    </View>
                  </View>
                  {selectedTracking.currentLocation && (
                    <View style={tw`flex-row items-center mt-2`}>
                      <Icon name="location" size={14} color="#6B7280" />
                      <Text style={tw`text-gray-600 text-sm font-medium ml-1`}>{selectedTracking.currentLocation}</Text>
                    </View>
                  )}
                </View>

                {/* Timeline */}
                {selectedTracking.trackingHistory?.length > 0 && (
                  <View style={tw`mb-5`}>
                    <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-3`}>Timeline</Text>
                    <View style={tw`bg-gray-50 rounded-[24px] p-5`}>
                      {[...selectedTracking.trackingHistory].reverse().map((h, idx) => (
                        <View key={idx} style={tw`flex-row ${idx < selectedTracking.trackingHistory.length - 1 ? 'mb-4' : ''}`}>
                          <View style={tw`items-center mr-3`}>
                            <View style={tw`w-8 h-8 rounded-full items-center justify-center ${idx === 0 ? 'bg-emerald-500' : 'bg-gray-200'}`}>
                              <Icon name={getTrackingStatusIcon(h.status)} size={14} color={idx === 0 ? 'white' : '#9CA3AF'} />
                            </View>
                            {idx < selectedTracking.trackingHistory.length - 1 && (
                              <View style={tw`w-0.5 h-6 bg-gray-200`} />
                            )}
                          </View>
                          <View style={tw`flex-1`}>
                            <View style={tw`flex-row items-center gap-2`}>
                              <Text style={tw`font-black text-sm ${idx === 0 ? 'text-emerald-700' : 'text-gray-700'}`}>
                                {TRACKING_LABELS[h.status] || h.status}
                              </Text>
                              <Text style={tw`text-gray-400 text-[10px] font-medium`}>
                                {h.timestamp ? new Date(h.timestamp).toLocaleString() : ''}
                              </Text>
                            </View>
                            {h.location && <Text style={tw`text-gray-500 text-xs mt-0.5`}>{h.location}</Text>}
                            {h.description && <Text style={tw`text-gray-400 text-xs mt-0.5`}>{h.description}</Text>}
                          </View>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {/* Carrier Info */}
                {selectedTracking.carrier?.name && (
                  <View style={tw`bg-gray-50 rounded-[24px] p-5 mb-5`}>
                    <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-2`}>Carrier</Text>
                    <View style={tw`flex-row items-center`}>
                      <Icon name="car" size={16} color="#6B7280" />
                      <Text style={tw`text-gray-900 font-bold text-sm ml-2`}>{selectedTracking.carrier.name}</Text>
                    </View>
                    {selectedTracking.carrier.contactNumber && (
                      <Text style={tw`text-gray-500 text-xs mt-1 ml-6`}>{selectedTracking.carrier.contactNumber}</Text>
                    )}
                  </View>
                )}

                {/* Estimated Delivery */}
                {selectedTracking.estimatedDeliveryDate && (
                  <View style={tw`bg-gray-50 rounded-[24px] p-5 mb-5`}>
                    <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-2`}>Estimated Delivery</Text>
                    <View style={tw`flex-row items-center`}>
                      <Icon name="calendar" size={16} color="#6B7280" />
                      <Text style={tw`text-gray-900 font-bold text-sm ml-2`}>
                        {new Date(selectedTracking.estimatedDeliveryDate).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Delivery Attempts */}
                {selectedTracking.deliveryAttempts?.length > 0 && (
                  <View style={tw`mb-5`}>
                    <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-3`}>Delivery Attempts</Text>
                    {selectedTracking.deliveryAttempts.map((a, idx) => (
                      <View key={idx} style={tw`bg-gray-50 rounded-[24px] p-5 mb-2 border border-gray-100 flex-row justify-between items-center`}>
                        <View style={tw`flex-1`}>
                          <View style={tw`flex-row items-center gap-2`}>
                            <View style={tw`w-8 h-8 rounded-full items-center justify-center ${
                              a.status === 'successful' ? 'bg-emerald-100' : a.status === 'failed' ? 'bg-red-100' : 'bg-amber-100'
                            }`}>
                              <Icon name={a.status === 'successful' ? 'checkmark' : a.status === 'failed' ? 'close' : 'time'} size={14} color={
                                a.status === 'successful' ? '#059669' : a.status === 'failed' ? '#DC2626' : '#D97706'
                              } />
                            </View>
                            <View>
                              <Text style={tw`font-black text-sm text-gray-900 capitalize`}>{a.status}</Text>
                              {a.reason && <Text style={tw`text-gray-500 text-xs`}>{a.reason}</Text>}
                            </View>
                          </View>
                        </View>
                        <Text style={tw`text-gray-400 text-[10px] font-medium`}>{a.timestamp ? new Date(a.timestamp).toLocaleString() : ''}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* Shipping Address */}
                {selectedTracking.shippingAddressSnapshot && (
                  <View style={tw`bg-gray-50 rounded-[24px] p-5 mb-5`}>
                    <Text style={tw`text-gray-400 font-black text-[10px] uppercase tracking-wider mb-2`}>Shipping Address</Text>
                    <Text style={tw`text-gray-900 font-bold text-sm`}>{selectedTracking.shippingAddressSnapshot.fullName}</Text>
                    <Text style={tw`text-gray-600 text-xs`}>
                      {selectedTracking.shippingAddressSnapshot.addressLine1}
                      {selectedTracking.shippingAddressSnapshot.addressLine2 ? `, ${selectedTracking.shippingAddressSnapshot.addressLine2}` : ''}
                    </Text>
                    <Text style={tw`text-gray-600 text-xs`}>
                      {[selectedTracking.shippingAddressSnapshot.city, selectedTracking.shippingAddressSnapshot.state, selectedTracking.shippingAddressSnapshot.postalCode].filter(Boolean).join(', ')}
                    </Text>
                    <Text style={tw`text-rose-500 font-bold text-xs mt-1`}>{selectedTracking.shippingAddressSnapshot.phoneNumber}</Text>
                  </View>
                )}

                <TouchableOpacity
                  onPress={() => setTrackingModalVisible(false)}
                  style={tw`bg-gray-900 p-4 rounded-3xl mb-2 items-center`}
                >
                  <Text style={tw`text-white font-black uppercase tracking-widest text-sm`}>Close</Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  )
}

export default OrdersScreen
