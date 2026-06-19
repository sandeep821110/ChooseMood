import { NativeModules, Platform } from 'react-native'

const { PayUModule } = NativeModules

export interface PayUResult {
  status: 'success' | 'failed' | 'cancelled'
  txnid?: string
  mihpayid?: string
  errorResponse?: string
}

export interface PayUParams {
  payuBaseUrl: string
  key: string
  txnid: string
  amount: string
  productinfo: string
  firstname: string
  email: string
  phone: string
  hash: string
  surl: string
  furl: string
  udf1: string
  udf2: string
}

export function openPayUPayment(params: PayUParams): Promise<PayUResult> {
  if (Platform.OS !== 'android') {
    return Promise.reject(new Error('PayU native module is only available on Android'))
  }

  if (!PayUModule) {
    return Promise.reject(
      new Error(
        'PayU native module not found. Make sure you have rebuilt the Android app after adding the native module:\n' +
        '  cd android && ./gradlew clean && ./gradlew installDebug'
      )
    )
  }

  return PayUModule.openPayment(
    params.payuBaseUrl,
    params.key,
    params.txnid,
    params.amount,
    params.productinfo,
    params.firstname,
    params.email,
    params.phone,
    params.hash,
    params.surl,
    params.furl,
    params.udf1,
    params.udf2
  )
}

export default { openPayUPayment }
