import logging
import os
from urllib.parse import quote

from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from rest_framework.views import APIView

from shop.models import ShopSettings
from .models import Inquiry
from .serializers import InquiryCreateSerializer, InquiryPublicSerializer
from .services.inquiry_service import InquiryValidationError, create_inquiry

logger = logging.getLogger(__name__)

FRONTEND_URL = os.environ.get("FRONTEND_URL", "http://localhost:3000")


def _build_handoff_url(channel: str, inquiry_url: str, settings: ShopSettings | None) -> str:
    message = f"Hey! I'd love to get more information about this:\n\n{inquiry_url}"
    encoded = quote(message)
    if channel == "whatsapp":
        number = settings.whatsapp_number if settings else "251900000000"
        return f"https://wa.me/{number}?text={encoded}"
    else:
        username = settings.telegram_username if settings else ""
        return f"https://t.me/{username}?text={encoded}" if username else f"https://t.me/?text={encoded}"


class InquiryCreateThrottle(AnonRateThrottle):
    rate = "5/hour"


class InquiryCreateView(APIView):
    permission_classes = [AllowAny]
    throttle_classes = [InquiryCreateThrottle]

    def post(self, request):
        ser = InquiryCreateSerializer(data=request.data)
        if not ser.is_valid():
            return Response(
                {**ser.errors, "detail": "Please check your inquiry and try again.", "code": "VALIDATION_ERROR"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            inquiry = create_inquiry(
                channel=ser.validated_data["channel"],
                raw_items=ser.validated_data["items"],
            )
        except InquiryValidationError as e:
            detail = e.detail
            if isinstance(detail, dict):
                payload = {**detail}
                payload.setdefault("detail", "Some products are no longer available.")
                payload.setdefault("code", "INQUIRY_UNAVAILABLE")
                return Response(payload, status=status.HTTP_422_UNPROCESSABLE_ENTITY)
            return Response(
                {"detail": str(detail), "code": "INQUIRY_INVALID"},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )
        except Exception:
            logger.exception("Failed to create inquiry")
            return Response(
                {"detail": "Could not submit your inquiry. Please try again.", "code": "INQUIRY_CREATE_FAILED"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        try:
            settings = ShopSettings.objects.first()
            inquiry_url = f"{FRONTEND_URL}/inquiry/{inquiry.public_token}"
            handoff_url = _build_handoff_url(inquiry.channel, inquiry_url, settings)
        except Exception:
            logger.exception("Inquiry created but failed to build handoff URL (inquiry_id=%s)", inquiry.pk)
            return Response(
                {"detail": "Your inquiry was saved, but we couldn't open the chat link. Please try again.", "code": "INQUIRY_HANDOFF_FAILED"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        return Response(
            {
                "reference": inquiry.reference,
                "channel": inquiry.channel,
                "total": str(inquiry.total),
                "item_count": inquiry.item_count,
                "inquiry_url": inquiry_url,
                "handoff_url": handoff_url,
            },
            status=status.HTTP_201_CREATED,
        )


class InquiryPublicView(APIView):
    permission_classes = [AllowAny]

    def get(self, request, token):
        try:
            inquiry = Inquiry.objects.prefetch_related(
                "items__plant__images", "items__pot__images"
            ).get(public_token=token)
        except (Inquiry.DoesNotExist, ValueError):
            return Response(
                {"detail": "Inquiry not found.", "code": "INQUIRY_NOT_FOUND"},
                status=status.HTTP_404_NOT_FOUND,
            )
        except Exception:
            logger.exception("Failed to load public inquiry")
            return Response(
                {"detail": "Could not load this inquiry. Please try again.", "code": "INQUIRY_LOAD_FAILED"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        try:
            ser = InquiryPublicSerializer(inquiry, context={"frontend_url": FRONTEND_URL})
            response = Response(ser.data)
            response["Cache-Control"] = "no-store, private"
            response["Referrer-Policy"] = "no-referrer"
            return response
        except Exception:
            logger.exception("Failed to serialize public inquiry (inquiry_id=%s)", inquiry.pk)
            return Response(
                {"detail": "Could not load this inquiry. Please try again.", "code": "INQUIRY_LOAD_FAILED"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
