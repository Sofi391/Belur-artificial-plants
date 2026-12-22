import logging
from django.core.exceptions import ImproperlyConfigured, ObjectDoesNotExist, PermissionDenied
from django.http import Http404
from rest_framework import exceptions as drf_exceptions
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import exception_handler as drf_exception_handler

logger = logging.getLogger(__name__)


def _safe_detail_text(detail):
    """Flatten DRF error detail into a single safe string."""
    if isinstance(detail, list):
        if not detail:
            return ""
        first = detail[0]
        if isinstance(first, (str, int, float, bool)):
            return str(first)
        return _safe_detail_text(first)
    if isinstance(detail, dict):
        # Prefer common DRF detail keys, otherwise first field error.
        if "detail" in detail:
            return _safe_detail_text(detail["detail"])
        for value in detail.values():
            text = _safe_detail_text(value)
            if text:
                return text
        return ""
    if isinstance(detail, (str, int, float, bool)):
        return str(detail)
    return ""


def _client_message(exc, response):
    # Preserve DRF's canonical auth/throttle messages.
    if isinstance(exc, (drf_exceptions.NotAuthenticated, drf_exceptions.AuthenticationFailed)):
        return _safe_detail_text(getattr(response, "data", None)) or "Authentication credentials were not provided."
    if isinstance(exc, drf_exceptions.PermissionDenied):
        return _safe_detail_text(getattr(response, "data", None)) or "You do not have permission to perform this action."
    if isinstance(exc, drf_exceptions.Throttled):
        return _safe_detail_text(getattr(response, "data", None)) or "Too many requests. Please try again later."
    if isinstance(exc, drf_exceptions.NotFound):
        return _safe_detail_text(getattr(response, "data", None)) or "Resource not found."
    if isinstance(exc, drf_exceptions.MethodNotAllowed):
        return "Method not allowed."
    if isinstance(exc, (drf_exceptions.ValidationError, drf_exceptions.ParseError)):
        extracted = _safe_detail_text(getattr(response, "data", None))
        return extracted or "Invalid request. Please check your input and try again."
    if isinstance(exc, drf_exceptions.APIException):
        return "Request could not be completed."
    return "Request could not be completed."


def _code_for_status(status_code):
    return {
        status.HTTP_400_BAD_REQUEST: "BAD_REQUEST",
        status.HTTP_401_UNAUTHORIZED: "UNAUTHORIZED",
        status.HTTP_403_FORBIDDEN: "FORBIDDEN",
        status.HTTP_404_NOT_FOUND: "NOT_FOUND",
        status.HTTP_405_METHOD_NOT_ALLOWED: "METHOD_NOT_ALLOWED",
        status.HTTP_415_UNSUPPORTED_MEDIA_TYPE: "UNSUPPORTED_MEDIA_TYPE",
        status.HTTP_429_TOO_MANY_REQUESTS: "TOO_MANY_REQUESTS",
        status.HTTP_500_INTERNAL_SERVER_ERROR: "INTERNAL_SERVER_ERROR",
        status.HTTP_502_BAD_GATEWAY: "BAD_GATEWAY",
        status.HTTP_503_SERVICE_UNAVAILABLE: "SERVICE_UNAVAILABLE",
    }.get(status_code, "ERROR")


def custom_exception_handler(exc, context):
    """
    Standardize API error responses while preserving DRF's status semantics.

    Response shape (kept compatible with existing frontend):
      { "detail": "<safe message>", "code": "<MACHINE_CODE>", ...optional field errors... }

    Field-level validation errors are preserved at top-level keys (DRF default)
    so existing admin UI that reads response.data.<field> continues to work.
    """
    request = context.get("request")
    view = context.get("view")
    view_name = view.__class__.__name__ if view else "unknown_view"
    method = getattr(request, "method", "?")
    path = getattr(request, "path", "?")

    # Let DRF build the response first (handles its own exception types).
    response = drf_exception_handler(exc, context)

    # Convert common Django exceptions to DRF-style responses.
    if response is None:
        if isinstance(exc, Http404) or isinstance(exc, ObjectDoesNotExist):
            response = Response({"detail": "Resource not found."}, status=status.HTTP_404_NOT_FOUND)
            exc = drf_exceptions.NotFound()
        elif isinstance(exc, PermissionDenied):
            response = Response(
                {"detail": "You do not have permission to perform this action."},
                status=status.HTTP_403_FORBIDDEN,
            )
            exc = drf_exceptions.PermissionDenied()
        elif isinstance(exc, ImproperlyConfigured):
            logger.exception("Server misconfiguration on %s %s (%s)", method, path, view_name)
            return Response(
                {"detail": "Service is temporarily unavailable. Please try again later.", "code": "SERVICE_UNAVAILABLE"},
                status=status.HTTP_503_SERVICE_UNAVAILABLE,
            )
        else:
            logger.exception("Unhandled exception on %s %s (%s)", method, path, view_name)
            return Response(
                {"detail": "An unexpected error occurred. Please try again.", "code": "INTERNAL_SERVER_ERROR"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

    status_code = response.status_code
    code = _code_for_status(status_code)
    message = _client_message(exc, response)

    # Log appropriately (no secrets / payload bodies).
    if status_code >= 500:
        logger.exception("Server error on %s %s (%s): %s", method, path, view_name, exc)
    elif status_code == status.HTTP_429_TOO_MANY_REQUESTS:
        logger.warning("Throttled %s %s (%s)", method, path, view_name)
    elif status_code >= 400 and not isinstance(exc, (drf_exceptions.NotAuthenticated,)):
        # Auth failures are common/noisy; log at debug. Other 4xx are useful at info.
        logger.info("Client error %s on %s %s (%s)", status_code, method, path, view_name)

    # Normalize payload.
    data = response.data
    if isinstance(data, dict):
        # Keep field errors, but guarantee a safe top-level detail + code.
        data.setdefault("detail", message)
        data["code"] = data.get("code") or code
        response.data = data
    elif isinstance(data, list):
        response.data = {"detail": message or "Invalid request.", "code": code, "errors": data}
    else:
        response.data = {"detail": message or "Request failed.", "code": code}

    return response
