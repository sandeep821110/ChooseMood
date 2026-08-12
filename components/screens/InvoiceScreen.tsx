import { View, Text, SafeAreaView, TouchableOpacity, ScrollView, ActivityIndicator, Alert, Platform } from 'react-native'
import React, { useState, useEffect } from 'react'
import tw from 'twrnc'
import Icon from 'react-native-vector-icons/Ionicons'
import { useNavigation, useRoute } from '@react-navigation/native'
import api from '../utils/api'
import { API } from '../utils/config'
import { generatePDF } from 'react-native-html-to-pdf'
import Share from 'react-native-share'

const InvoiceScreen = () => {
  const navigation = useNavigation<any>()
  const route = useRoute<any>()
  const { orderId } = route.params || {}
  const [invoice, setInvoice] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [downloading, setDownloading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!orderId) {
      setError('Order ID not provided')
      setLoading(false)
      return
    }
    fetchInvoice()
  }, [orderId])

  const fetchInvoice = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get(`${API.ORDERS}/${orderId}/invoice`)
      setInvoice(res.data?.invoice || res.data?.data)
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to load invoice')
    } finally {
      setLoading(false)
    }
  }

  const buildInvoiceHTML = (inv: any): string => {
    const itemsHtml = (inv.items || []).map((item: any, idx: number) => `
      <tr>
        <td>${item.name}${item.size ? `<br/><span style="color:#888;font-size:11px;">Size: ${item.size}</span>` : ''}</td>
        <td style="text-align:center">${item.quantity}</td>
        <td style="text-align:right">₹${item.total}</td>
      </tr>
    `).join('')

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          * { margin:0; padding:0; box-sizing:border-box; }
          body { font-family: 'Helvetica', 'Arial', sans-serif; color: #1F2937; padding: 40px; }
          .header { text-align:center; margin-bottom:30px; }
          .header h1 { font-size:28px; font-weight:900; color:#111827; letter-spacing:2px; }
          .header p { color:#6B7280; font-size:13px; margin-top:4px; }
          .divider { border:none; border-top:2px solid #E5E7EB; margin:20px 0; }
          .info-row { display:flex; justify-content:space-between; margin-bottom:6px; }
          .info-label { color:#9CA3AF; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1px; }
          .info-value { color:#1F2937; font-size:14px; font-weight:700; }
          .bill-to { margin:24px 0; }
          .bill-to h3 { color:#9CA3AF; font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:1px; margin-bottom:6px; }
          .bill-to .name { font-size:16px; font-weight:900; color:#111827; }
          .bill-to .detail { color:#6B7280; font-size:13px; margin-top:2px; }
          table { width:100%; border-collapse:collapse; margin:20px 0; }
          th { background:#111827; color:white; font-size:10px; font-weight:900; text-transform:uppercase; letter-spacing:1px; padding:12px 16px; text-align:left; }
          th:last-child { text-align:right; }
          th:nth-child(2) { text-align:center; }
          td { padding:12px 16px; border-bottom:1px solid #F3F4F6; font-size:13px; color:#1F2937; }
          td:last-child { text-align:right; font-weight:900; }
          td:nth-child(2) { text-align:center; }
          .totals { margin-top:20px; border-top:2px solid #E5E7EB; padding-top:16px; }
          .total-row { display:flex; justify-content:space-between; margin-bottom:8px; }
          .total-row .label { color:#6B7280; font-size:14px; font-weight:600; }
          .total-row .value { color:#1F2937; font-size:14px; font-weight:700; }
          .grand-total { display:flex; justify-content:space-between; margin-top:12px; padding-top:12px; border-top:2px solid #D1D5DB; }
          .grand-total .label { font-size:18px; font-weight:900; color:#111827; }
          .grand-total .value { font-size:22px; font-weight:900; color:#7C3AED; }
          .footer { text-align:center; margin-top:40px; color:#9CA3AF; font-size:12px; }
          .badge { display:inline-block; padding:4px 12px; border-radius:20px; font-size:10px; font-weight:900; text-transform:uppercase; letter-spacing:1px; }
          .badge-paid { background:#D1FAE5; color:#065F46; }
          .badge-pending { background:#FEF3C7; color:#92400E; }
          .payment-ref { text-align:center; margin-top:20px; padding:12px; background:#F9FAFB; border-radius:8px; }
          .payment-ref span { color:#9CA3AF; font-size:9px; font-weight:700; text-transform:uppercase; letter-spacing:1px; }
          .payment-ref p { color:#1F2937; font-size:12px; font-weight:700; margin-top:4px; word-break:break-all; }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>TAX INVOICE</h1>
          <p>${inv.invoiceNumber || ''}</p>
        </div>
        <hr class="divider"/>
        <div class="info-row">
          <span class="info-label">Order Number</span>
          <span class="info-value">#${inv.orderNumber || ''}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Date</span>
          <span class="info-value">${inv.date ? new Date(inv.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : ''}</span>
        </div>
        <div class="info-row">
          <span class="info-label">Payment</span>
          <span class="info-value">${(inv.paymentMethod || '').toUpperCase()}</span>
        </div>
        ${inv.paymentStatus ? `
        <div style="margin-top:10px;">
          <span class="badge ${inv.paymentStatus?.toLowerCase() === 'paid' || inv.paymentStatus?.toLowerCase() === 'completed' ? 'badge-paid' : 'badge-pending'}">${inv.paymentStatus}</span>
        </div>` : ''}
        <div class="bill-to">
          <h3>Bill To</h3>
          <div class="name">${inv.customer?.name || ''}</div>
          ${inv.customer?.email ? `<div class="detail">${inv.customer.email}</div>` : ''}
          ${inv.customer?.phone ? `<div class="detail">${inv.customer.phone}</div>` : ''}
          ${inv.customer?.address ? `<div class="detail">${inv.customer.address}</div>` : ''}
        </div>
        <table>
          <thead>
            <tr><th>Item</th><th>Qty</th><th>Amount</th></tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        <div class="totals">
          <div class="total-row">
            <span class="label">Subtotal</span>
            <span class="value">₹${inv.billing?.subtotal || 0}</span>
          </div>
          <div class="total-row">
            <span class="label">Shipping</span>
            <span class="value">${inv.billing?.shipping === 0 ? 'FREE' : '₹' + (inv.billing?.shipping || 0)}</span>
          </div>
          ${(inv.billing?.discount || 0) > 0 ? `
          <div class="total-row">
            <span class="label">${inv.billing?.couponCode ? `Coupon (${inv.billing.couponCode})` : 'Discount'}</span>
            <span class="value" style="color:#059669;">-₹${inv.billing.discount}</span>
          </div>` : ''}
        </div>
        <div class="grand-total">
          <span class="label">Total</span>
          <span class="value">₹${inv.billing?.total || 0}</span>
        </div>
        ${inv.paymentId ? `
        <div class="payment-ref">
          <span>Payment Reference</span>
          <p>${inv.paymentId}</p>
        </div>` : ''}
        <div class="footer">Thank you for your purchase!</div>
      </body>
      </html>
    `
  }

  const handleDownloadPDF = async () => {
    if (!invoice) return
    setDownloading(true)
    try {
      const html = buildInvoiceHTML(invoice)
      const fileName = `Invoice_${invoice.orderNumber || invoice.invoiceNumber || 'order'}`
      const pdf = await generatePDF({
        html,
        fileName,
        directory: 'Documents',
      })
      const filePath = Platform.OS === 'android' ? `file://${pdf.filePath}` : pdf.filePath
      await Share.open({
        title: 'Download Invoice',
        message: 'Here is your invoice',
        url: filePath,
        type: 'application/pdf',
        filename: `${fileName}.pdf`,
        subject: `Invoice #${invoice.orderNumber || ''}`,
      })
    } catch (err: any) {
      if (err?.message !== 'User did not share') {
        Alert.alert('Download Failed', err?.message || 'Could not share PDF')
      }
    } finally {
      setDownloading(false)
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={tw`flex-1 bg-white`}>
        <View style={tw`flex-1 justify-center items-center`}>
          <ActivityIndicator size="large" color="#7C3AED" />
        </View>
      </SafeAreaView>
    )
  }

  if (error) {
    return (
      <SafeAreaView style={tw`flex-1 bg-white`}>
        <View style={tw`flex-1 justify-center items-center px-6`}>
          <Icon name="document-text-outline" size={64} color="#D1D5DB" />
          <Text style={tw`text-red-500 font-bold text-center mt-4 mb-4`}>{error}</Text>
          <TouchableOpacity onPress={fetchInvoice} style={tw`bg-rose-500 px-8 py-3 rounded-xl shadow-md shadow-rose-500/30`}>
            <Text style={tw`text-white font-bold`}>Retry</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    )
  }

  if (!invoice) return null

  return (
    <SafeAreaView style={tw`flex-1 bg-gray-50`}>
      <View style={tw`bg-white px-6 py-5 flex-row items-center border-b border-gray-100`}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={tw`bg-gray-100 p-2 rounded-xl mr-4`}>
          <Icon name="chevron-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <View style={tw`flex-1`}>
          <Text style={tw`text-2xl font-black text-gray-900`}>Invoice</Text>
          <Text style={tw`text-gray-400 text-xs font-bold`}>{invoice.invoiceNumber}</Text>
        </View>
        <TouchableOpacity
          onPress={handleDownloadPDF}
          disabled={downloading}
          style={tw`${downloading ? 'bg-gray-300' : 'bg-rose-500'} px-4 py-2.5 rounded-xl flex-row items-center shadow-md shadow-rose-500/30`}
        >
          {downloading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Icon name="download-outline" size={18} color="white" />
              <Text style={tw`text-white font-black text-xs ml-1.5 uppercase`}>PDF</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={tw`p-5 pb-10`}>
        <View style={tw`bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-4`}>
          <View style={tw`items-center mb-6`}>
            <Text style={tw`text-2xl font-black text-gray-900`}>TAX INVOICE</Text>
            <Text style={tw`text-gray-400 text-xs font-medium mt-1`}>{invoice.invoiceNumber}</Text>
          </View>

          <View style={tw`border-t border-b border-gray-100 py-4 mb-4`}>
            <View style={tw`flex-row justify-between mb-1.5`}>
              <Text style={tw`text-gray-400 text-[10px] font-black uppercase tracking-wider`}>Order Number</Text>
              <Text style={tw`text-gray-900 font-bold text-sm`}>#{invoice.orderNumber}</Text>
            </View>
            <View style={tw`flex-row justify-between mb-1.5`}>
              <Text style={tw`text-gray-400 text-[10px] font-black uppercase tracking-wider`}>Date</Text>
              <Text style={tw`text-gray-900 font-bold text-sm`}>{new Date(invoice.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</Text>
            </View>
            <View style={tw`flex-row justify-between`}>
              <Text style={tw`text-gray-400 text-[10px] font-black uppercase tracking-wider`}>Payment</Text>
              <Text style={tw`text-gray-900 font-bold text-sm uppercase`}>{invoice.paymentMethod}</Text>
            </View>
          </View>

          <View style={tw`mb-5`}>
            <Text style={tw`text-gray-400 text-[10px] font-black uppercase tracking-wider mb-2`}>Bill To</Text>
            <Text style={tw`text-gray-900 font-black text-base`}>{invoice.customer.name}</Text>
            {invoice.customer.email && <Text style={tw`text-gray-500 text-sm`}>{invoice.customer.email}</Text>}
            {invoice.customer.phone && <Text style={tw`text-gray-500 text-sm`}>{invoice.customer.phone}</Text>}
            {invoice.customer.address && <Text style={tw`text-gray-400 text-xs mt-1`}>{invoice.customer.address}</Text>}
          </View>
        </View>

        <View style={tw`bg-white rounded-[32px] shadow-sm border border-gray-100 overflow-hidden mb-4`}>
          <View style={tw`bg-gray-900 px-6 py-3 flex-row`}>
            <Text style={tw`flex-[2] text-white font-black text-[10px] uppercase tracking-wider`}>Item</Text>
            <Text style={tw`flex-1 text-white font-black text-[10px] uppercase tracking-wider text-center`}>Qty</Text>
            <Text style={tw`flex-1 text-white font-black text-[10px] uppercase tracking-wider text-right`}>Amount</Text>
          </View>
          {invoice.items.map((item: any, idx: number) => (
            <View key={idx} style={tw`flex-row items-center px-6 py-3 ${idx < invoice.items.length - 1 ? 'border-b border-gray-50' : ''}`}>
              <View style={tw`flex-[2]`}>
                <Text style={tw`text-gray-900 font-bold text-sm`} numberOfLines={1}>{item.name}</Text>
                {item.size && <Text style={tw`text-gray-400 text-[10px] font-bold`}>Size: {item.size}</Text>}
              </View>
              <Text style={tw`flex-1 text-gray-900 font-bold text-sm text-center`}>×{item.quantity}</Text>
              <Text style={tw`flex-1 text-gray-900 font-black text-sm text-right`}>₹{item.total}</Text>
            </View>
          ))}
        </View>

        <View style={tw`bg-white rounded-[32px] p-6 shadow-sm border border-gray-100 mb-6`}>
          <View style={tw`flex-row justify-between mb-2`}>
            <Text style={tw`text-gray-500 font-bold`}>Subtotal</Text>
            <Text style={tw`text-gray-900 font-black`}>₹{invoice.billing.subtotal}</Text>
          </View>
          <View style={tw`flex-row justify-between mb-2`}>
            <Text style={tw`text-gray-500 font-bold`}>Shipping</Text>
            {invoice.billing.shipping === 0 ? (
              <Text style={tw`text-emerald-600 font-black`}>FREE</Text>
            ) : (
              <Text style={tw`text-gray-900 font-black`}>₹{invoice.billing.shipping}</Text>
            )}
          </View>
          {invoice.billing.discount > 0 && (
            <View style={tw`flex-row justify-between mb-2`}>
              <Text style={tw`text-gray-500 font-bold`}>{invoice.billing.couponCode ? `Coupon (${invoice.billing.couponCode})` : 'Discount'}</Text>
              <Text style={tw`text-emerald-600 font-black`}>-₹{invoice.billing.discount}</Text>
            </View>
          )}
          <View style={tw`h-px bg-gray-100 my-3`} />
          <View style={tw`flex-row justify-between`}>
            <Text style={tw`text-gray-900 text-lg font-black`}>Total</Text>
            <Text style={tw`text-rose-500 text-xl font-black`}>₹{invoice.billing.total}</Text>
          </View>
        </View>

        {invoice.paymentId && (
          <View style={tw`bg-gray-50 rounded-[32px] p-4 border border-gray-100 items-center mb-6`}>
            <Text style={tw`text-gray-400 text-[9px] font-black uppercase tracking-wider`}>Payment Reference</Text>
            <Text style={tw`text-gray-900 font-bold text-xs mt-1`}>{invoice.paymentId}</Text>
          </View>
        )}

        <TouchableOpacity
          onPress={handleDownloadPDF}
          disabled={downloading}
          style={tw`${downloading ? 'bg-gray-300' : 'bg-gray-900'} py-4 rounded-3xl flex-row items-center justify-center mb-3`}
        >
          {downloading ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Icon name="download-outline" size={20} color="white" />
              <Text style={tw`text-white font-black text-sm uppercase ml-2 tracking-wider`}>Download PDF</Text>
            </>
          )}
        </TouchableOpacity>

        <Text style={tw`text-gray-400 text-[10px] text-center font-medium`}>
          Thank you for your purchase!
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

export default InvoiceScreen