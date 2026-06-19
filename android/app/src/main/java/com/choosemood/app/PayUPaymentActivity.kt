package com.choosemood.app

import android.annotation.SuppressLint
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.net.Uri
import android.os.Bundle
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.ProgressBar
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity

class PayUPaymentActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var progressBar: ProgressBar
    private lateinit var statusText: TextView

    companion object {
        const val EXTRA_HTML_DATA = "html_data"
        const val EXTRA_PAYMENT_URL = "payment_url"

        const val RESULT_STATUS = "status"
        const val RESULT_TXNID = "txnid"
        const val RESULT_MIHPAYID = "mihpayid"
        const val RESULT_ERROR = "error_response"

        private val SUCCESS_PATTERNS = listOf(
            "payu_status=success",
            "payu-return"
        )
        private val FAILED_PATTERNS = listOf(
            "payu_status=failed",
            "payu_status=error"
        )
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_payu_payment)

        webView = findViewById(R.id.payu_webview)
        progressBar = findViewById(R.id.payu_progress)
        statusText = findViewById(R.id.payu_status_text)

        setupWebView()

        val htmlData = intent.getStringExtra(EXTRA_HTML_DATA)
        val paymentUrl = intent.getStringExtra(EXTRA_PAYMENT_URL)

        if (htmlData != null) {
            webView.loadDataWithBaseURL(paymentUrl, htmlData, "text/html", "UTF-8", null)
        } else if (paymentUrl != null) {
            webView.loadUrl(paymentUrl)
        } else {
            finishWithResult("failed", error = "No payment data provided")
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    private fun setupWebView() {
        webView.settings.apply {
            javaScriptEnabled = true
            domStorageEnabled = true
            loadWithOverviewMode = true
            useWideViewPort = true
            builtInZoomControls = true
            displayZoomControls = false
            setSupportMultipleWindows(true)
            allowContentAccess = true
            allowFileAccess = false
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onProgressChanged(view: WebView?, newProgress: Int) {
                progressBar.progress = newProgress
                progressBar.visibility = if (newProgress < 100) View.VISIBLE else View.GONE
            }

            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: android.os.Message?
            ): Boolean {
                // Intercept popup window requests — if the URL is non-HTTP (UPI deep link),
                // handle it directly instead of creating a new window
                val url = view?.hitTestResult?.extra
                if (url != null && handleNonHttpUrl(url)) {
                    return true
                }
                // For actual HTTP popups, create a new WebView that inherits our client
                val newWebView = WebView(this@PayUPaymentActivity).apply {
                    settings.javaScriptEnabled = true
                    webViewClient = webView.webViewClient
                }
                resultMsg?.obj = newWebView
                resultMsg?.sendToTarget()
                return true
            }
        }

        webView.webViewClient = object : WebViewClient() {
            override fun onPageStarted(view: WebView?, url: String?, favicon: Bitmap?) {
                super.onPageStarted(view, url, favicon)
                url?.let {
                    if (checkUrlForResult(it)) {
                        view?.stopLoading()
                        return
                    }
                    if (handleNonHttpUrl(it)) {
                        view?.stopLoading()
                        return
                    }
                }
            }

            override fun onPageFinished(view: WebView?, url: String?) {
                super.onPageFinished(view, url)
            }

            override fun shouldOverrideUrlLoading(view: WebView?, request: WebResourceRequest?): Boolean {
                val url = request?.url?.toString() ?: return false
                if (checkUrlForResult(url)) return true
                if (handleNonHttpUrl(url)) return true
                return false
            }

            @Suppress("DEPRECATION")
            override fun shouldOverrideUrlLoading(view: WebView?, url: String?): Boolean {
                if (url == null) return false
                if (checkUrlForResult(url)) return true
                if (handleNonHttpUrl(url)) return true
                return false
            }

            @Suppress("DEPRECATION")
            override fun onReceivedError(
                view: WebView?,
                errorCode: Int,
                description: String?,
                failingUrl: String?
            ) {
                super.onReceivedError(view, errorCode, description, failingUrl)
                if (failingUrl != null && handleNonHttpUrl(failingUrl)) {
                    view?.stopLoading()
                    return
                }
            }

            override fun onReceivedError(
                view: WebView?,
                request: WebResourceRequest?,
                error: WebResourceError?
            ) {
                super.onReceivedError(view, request, error)
                val failingUrl = request?.url?.toString()
                val errorCode = error?.errorCode
                if (failingUrl != null && handleNonHttpUrl(failingUrl)) {
                    view?.stopLoading()
                    return
                }
            }
        }
    }

    private fun handleNonHttpUrl(url: String): Boolean {
        val lowerUrl = url.lowercase().trim()
        if (lowerUrl.startsWith("http://") || lowerUrl.startsWith("https://") || lowerUrl.startsWith("about:") || lowerUrl.startsWith("javascript:")) {
            return false
        }

        // Build intent from the raw URL.
        // The UPI VPA in the query may contain "@" (e.g. pa=merchant@bank).
        // Some Android versions' Uri.parse() can misinterpret "@" in the query,
        // so we also try encoding it as %40 as a fallback.
        val intent = buildUpiIntent(url)
        if (intent == null) {
            runOnUiThread {
                finishWithResult("failed", error = "Invalid payment URL")
            }
            return true
        }

        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_NO_HISTORY)

        // Try launching the intent directly.
        // If it fails, try with @ encoded as %40 in case Uri.parse mishandles it.
        try {
            startActivity(intent)
            return true
        } catch (_: Exception) {
            // Fall through to fallback
        }

        // Fallback: replace bare "@" in query values with %40
        val escapedUrl = url.replace(Regex("(?<==)[^&$]+@[^&$]+"), { m ->
            m.value.replace("@", "%40")
        })
        val fallbackIntent = buildUpiIntent(escapedUrl)
        if (fallbackIntent != null) {
            try {
                startActivity(fallbackIntent)
                return true
            } catch (_: Exception) {
                // Fall through to dialog
            }
        }

        // Show dialog with diagnostic info
        runOnUiThread {
            val scheme = Uri.parse(url).scheme?.lowercase() ?: "unknown"
            val appsFound = packageManager.queryIntentActivities(
                Intent(Intent.ACTION_VIEW, Uri.parse("upi://pay")), 0
            )
            val appNames = if (appsFound.isEmpty()) "none" else
                appsFound.joinToString(", ") { it.activityInfo.packageName }

            AlertDialog.Builder(this)
                .setTitle("Payment App Required")
                .setMessage(
                    "To pay with UPI, please install a UPI app (Google Pay, PhonePe, Paytm, BHIM).\n\n" +
                    "This app tried to open: $scheme://\n\n" +
                    "(Detected UPI apps: $appNames)"
                )
                .setPositiveButton("OK") { _, _ ->
                    finishWithResult("failed", error = "No UPI app found for $scheme://")
                }
                .setCancelable(false)
                .show()
        }
        return true
    }

    private fun buildUpiIntent(url: String): Intent? {
        return try {
            val i = if (url.lowercase().startsWith("intent://")) {
                Intent.parseUri(url, Intent.URI_INTENT_SCHEME)
            } else {
                Intent(Intent.ACTION_VIEW, Uri.parse(url))
            }
            i
        } catch (_: Exception) {
            null
        }
    }

    private fun checkUrlForResult(url: String): Boolean {
        val lowerUrl = url.lowercase()

        if (SUCCESS_PATTERNS.any { lowerUrl.contains(it) }) {
            val txnid = extractParam(url, "txnid")
            val mihpayid = extractParam(url, "mihpayid")
            finishWithResult("success", txnid = txnid, mihpayid = mihpayid)
            return true
        }

        if (FAILED_PATTERNS.any { lowerUrl.contains(it) }) {
            val txnid = extractParam(url, "txnid")
            val errorMsg = extractParam(url, "message") ?: extractParam(url, "error") ?: "Payment failed"
            finishWithResult("failed", txnid = txnid, error = errorMsg)
            return true
        }

        if (lowerUrl.contains("payu_status=pending")) {
            return false
        }

        return false
    }

    private fun extractParam(url: String, param: String): String? {
        val regex = Regex("[?&]${param}=([^&]+)")
        val match = regex.find(url) ?: return null
        return try {
            java.net.URLDecoder.decode(match.groupValues[1], "UTF-8")
        } catch (_: Exception) {
            match.groupValues[1]
        }
    }

    private fun finishWithResult(status: String, txnid: String? = null, mihpayid: String? = null, error: String? = null) {
        setResult(RESULT_OK, intent.apply {
            putExtra(RESULT_STATUS, status)
            txnid?.let { putExtra(RESULT_TXNID, it) }
            mihpayid?.let { putExtra(RESULT_MIHPAYID, it) }
            error?.let { putExtra(RESULT_ERROR, it) }
        })
        finish()
    }

    override fun onBackPressed() {
        if (webView.canGoBack()) {
            webView.goBack()
        } else {
            finishWithResult("cancelled", error = "Payment cancelled by user")
        }
    }
}
