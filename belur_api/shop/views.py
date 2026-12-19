import logging

from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle

from .models import ShopSettings
from .serializers import ContactMessageSerializer, ShopSettingsSerializer
from .utils import WEEKDAY_NAMES

logger = logging.getLogger(__name__)


class ContactFormThrottle(AnonRateThrottle):
    """Throttle contact form submissions to prevent spam."""
    rate = "3/hour"


@api_view(["GET"])
@permission_classes([AllowAny])
def shop_settings(request):
    """
    GET /api/shop/
    Returns shop information, location, contact details and opening hours.
    Returns 404 if the singleton ShopSettings has not been configured.
    """
    try:
        settings = ShopSettings.objects.prefetch_related("hours").get(pk=1)
    except ShopSettings.DoesNotExist:
        logger.info("Shop settings requested but not configured")
        return Response(
            {"detail": "Shop settings have not been configured yet.", "code": "SHOP_SETTINGS_NOT_CONFIGURED"},
            status=status.HTTP_404_NOT_FOUND,
        )
    except Exception:
        logger.exception("Failed to load shop settings")
        return Response(
            {"detail": "Could not load shop information. Please try again.", "code": "SHOP_SETTINGS_LOAD_FAILED"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    try:
        serializer = ShopSettingsSerializer(settings)

        # Ensure all 7 days are present in the response
        response_data = serializer.data
        existing_hours = {hour["weekday"]: hour for hour in response_data["hours"]}

        # Fill in missing days with closed status
        all_hours = []
        for weekday in range(7):
            if weekday in existing_hours:
                all_hours.append(existing_hours[weekday])
            else:
                all_hours.append({
                    "weekday": weekday,
                    "weekday_name": WEEKDAY_NAMES[weekday],
                    "opens": None,
                    "closes": None,
                })

        response_data["hours"] = all_hours
        return Response(response_data)
    except Exception:
        logger.exception("Failed to serialize shop settings")
        return Response(
            {"detail": "Could not load shop information. Please try again.", "code": "SHOP_SETTINGS_LOAD_FAILED"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


@api_view(["POST"])
@permission_classes([AllowAny])
@throttle_classes([ContactFormThrottle])
def contact_submit(request):
    """
    POST /api/contact/
    Accepts contact form submissions with throttling to prevent spam.
    Returns 201 Created on success.
    """
    serializer = ContactMessageSerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
            {**serializer.errors, "detail": "Please check the form and try again.", "code": "VALIDATION_ERROR"},
            status=status.HTTP_400_BAD_REQUEST,
        )

    try:
        serializer.save()
    except Exception:
        logger.exception("Failed to save contact message")
        return Response(
            {"detail": "Could not send your message right now. Please try again.", "code": "CONTACT_SUBMIT_FAILED"},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )

    return Response(
        {"detail": "Message sent successfully.", "code": "CONTACT_MESSAGE_SENT"},
        status=status.HTTP_201_CREATED,
    )
