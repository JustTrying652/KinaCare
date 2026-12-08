import base64
import logging

import requests
from django.conf import settings
from django.core.cache import cache
from django.utils import timezone

logger = logging.getLogger(__name__)

TIMEOUT = 20
PUSH_TIMEOUT = 45
TOKEN_CACHE_KEY = "mpesa_access_token"


class DarajaError(Exception):
    pass


def is_configured():
    return all([
        settings.MPESA_CONSUMER_KEY,
        settings.MPESA_CONSUMER_SECRET,
        settings.MPESA_SHORTCODE,
        settings.MPESA_PASSKEY,
        settings.MPESA_CALLBACK_BASE_URL,
        settings.MPESA_CALLBACK_SECRET,
    ])


def _base_url():
    if settings.MPESA_ENVIRONMENT == "production":
        return "https://api.safaricom.co.ke"
    return "https://sandbox.safaricom.co.ke"


def _get_token():
    token = cache.get(TOKEN_CACHE_KEY)
    if token:
        return token
    try:
        response = requests.get(
            f"{_base_url()}/oauth/v1/generate",
            params={"grant_type": "client_credentials"},
            auth=(settings.MPESA_CONSUMER_KEY, settings.MPESA_CONSUMER_SECRET),
            timeout=TIMEOUT,
        )
        data = response.json()
    except (requests.RequestException, ValueError) as exc:
        logger.error("M-Pesa token request failed: %s", exc)
        raise DarajaError("Could not reach M-Pesa. Please try again.") from exc

    token = data.get("access_token")
    if not response.ok or not token:
        logger.error("M-Pesa token error: %s %s", response.status_code, data)
        raise DarajaError("M-Pesa rejected our credentials.")
    cache.set(TOKEN_CACHE_KEY, token, 3000)  # tokens last about an hour
    return token


def _password_and_timestamp():
    timestamp = timezone.localtime().strftime("%Y%m%d%H%M%S")
    raw = f"{settings.MPESA_SHORTCODE}{settings.MPESA_PASSKEY}{timestamp}"
    return base64.b64encode(raw.encode()).decode(), timestamp


def _post(path, payload, timeout=TIMEOUT):
    token = _get_token()
    try:
        response = requests.post(
            f"{_base_url()}{path}",
            json=payload,
            headers={"Authorization": f"Bearer {token}"},
            timeout=timeout,
        )
        data = response.json()
    except requests.Timeout as exc:
        logger.error("M-Pesa request to %s timed out after %ss", path, timeout)
        raise DarajaError("M-Pesa is taking too long to respond. Please try again.") from exc
    except (requests.RequestException, ValueError) as exc:
        logger.error("M-Pesa request to %s failed: %s", path, exc)
        raise DarajaError("Could not reach M-Pesa. Please try again.") from exc
    if response.status_code == 401:
        cache.delete(TOKEN_CACHE_KEY)
    return response, data

def stk_push(*, phone, amount, reference, description, callback_url):
    password, timestamp = _password_and_timestamp()
    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": amount,
        "PartyA": phone,
        "PartyB": settings.MPESA_SHORTCODE,
        "PhoneNumber": phone,
        "CallBackURL": callback_url,
        "AccountReference": reference,   # max 12 characters
        "TransactionDesc": description,  # max 13 characters
    }
    response, data = _post("/mpesa/stkpush/v1/processrequest", payload, timeout=PUSH_TIMEOUT)
    if not response.ok or str(data.get("ResponseCode")) != "0":
        logger.error("STK Push rejected: %s %s", response.status_code, data)
        raise DarajaError(
            data.get("errorMessage")
            or data.get("ResponseDescription")
            or "M-Pesa could not start the payment."
        )
    return data  # MerchantRequestID, CheckoutRequestID, CustomerMessage


def stk_query(checkout_request_id):
    password, timestamp = _password_and_timestamp()
    payload = {
        "BusinessShortCode": settings.MPESA_SHORTCODE,
        "Password": password,
        "Timestamp": timestamp,
        "CheckoutRequestID": checkout_request_id,
    }
    response, data = _post("/mpesa/stkpushquery/v1/query", payload)
    if not response.ok:
        raise DarajaError(
            f"{data.get('errorCode', response.status_code)}: "
            f"{data.get('errorMessage', 'Status not available yet.')}"
        )
    return data