package com.choosemood.app

import android.app.Activity
import android.content.Intent
import com.facebook.react.bridge.*

class PayUModule(context: ReactApplicationContext) :
    ReactContextBaseJavaModule(context),
    ActivityEventListener {

    private var promise: Promise? = null

    init {
        context.addActivityEventListener(this)
    }

    override fun getName(): String = "PayUModule"

    @ReactMethod
    fun openPayment(
        payuBaseUrl: String,
        key: String,
        txnid: String,
        amount: String,
        productinfo: String,
        firstname: String,
        email: String,
        phone: String,
        hash: String,
        surl: String,
        furl: String,
        udf1: String,
        udf2: String,
        promise: Promise
    ) {
        this.promise = promise

        try {
            val activity = reactApplicationContext.currentActivity
            if (activity == null) {
                promise.reject("NO_ACTIVITY", "Current activity is not available")
                return
            }

            val formParams = mapOf(
                "key" to key,
                "txnid" to txnid,
                "amount" to amount,
                "productinfo" to productinfo,
                "firstname" to firstname,
                "email" to email,
                "phone" to phone,
                "hash" to hash,
                "surl" to surl,
                "furl" to furl,
                "udf1" to udf1,
                "udf2" to udf2,
                "service_provider" to "payu_paisa"
            )

            val formHtml = buildPayuFormHtml(payuBaseUrl, formParams)

            val intent = Intent(activity, PayUPaymentActivity::class.java)
            intent.putExtra(PayUPaymentActivity.EXTRA_HTML_DATA, formHtml)
            intent.putExtra(PayUPaymentActivity.EXTRA_PAYMENT_URL, payuBaseUrl)
            activity.startActivityForResult(intent, PAYU_REQUEST_CODE)
        } catch (e: Exception) {
            promise.reject("PAYU_ERROR", "Failed to open PayU payment: ${e.message}", e)
        }
    }

    private fun buildPayuFormHtml(baseUrl: String, params: Map<String, String>): String {
        val fields = params.entries.joinToString("\n") { (key, value) ->
            "<input type=\"hidden\" name=\"${escapeHtml(key)}\" value=\"${escapeHtml(value)}\" />"
        }

        return """
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>PayU Payment</title>
    <style>
        body { margin: 0; padding: 0; background: #f3f4f6; display: flex; justify-content: center; align-items: center; min-height: 100vh; font-family: -apple-system, BlinkMacSystemFont, sans-serif; }
        .loader { text-align: center; padding: 40px; }
        .spinner { width: 40px; height: 40px; border: 4px solid #e5e7eb; border-top-color: #2563eb; border-radius: 50%; animation: spin 0.8s linear infinite; margin: 0 auto 16px; }
        @keyframes spin { to { transform: rotate(360deg); } }
        .loader p { color: #6b7280; font-size: 14px; margin: 0; }
    </style>
</head>
<body>
    <div class="loader">
        <div class="spinner"></div>
        <p>Redirecting to payment gateway...</p>
    </div>
    <form id="payuForm" action="${escapeHtml(baseUrl)}/_payment" method="POST">
        $fields
        <input type="submit" value="Pay Now" style="display:none;" />
    </form>
    <script>document.getElementById('payuForm').submit();</script>
</body>
</html>
        """.trimIndent()
    }

    private fun escapeHtml(text: String): String {
        return text
            .replace("&", "&amp;")
            .replace("<", "&lt;")
            .replace(">", "&gt;")
            .replace("\"", "&quot;")
            .replace("'", "&#39;")
    }

    override fun onActivityResult(activity: Activity, requestCode: Int, resultCode: Int, data: Intent?) {
        if (requestCode == PAYU_REQUEST_CODE) {
            val p = promise
            if (p == null) return

            val status = data?.getStringExtra(PayUPaymentActivity.RESULT_STATUS) ?: "failed"
            val resultMap = Arguments.createMap().apply {
                putString("status", status)
                putString("txnid", data?.getStringExtra(PayUPaymentActivity.RESULT_TXNID) ?: "")
                putString("mihpayid", data?.getStringExtra(PayUPaymentActivity.RESULT_MIHPAYID) ?: "")
                putString("errorResponse", data?.getStringExtra(PayUPaymentActivity.RESULT_ERROR) ?: "")
            }
            p.resolve(resultMap)
            this.promise = null
        }
    }

    override fun onNewIntent(intent: Intent) {}

    companion object {
        private const val PAYU_REQUEST_CODE = 1001
    }
}
