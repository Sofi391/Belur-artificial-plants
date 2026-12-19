import logging

from botocore.exceptions import BotoCoreError, ClientError
from rest_framework import status
from rest_framework.authentication import SessionAuthentication
from rest_framework.response import Response
from rest_framework.views import APIView

from dashboard.permissions import IsSuperUser
from dashboard.serializers.images import ConfirmUploadSerializer, UploadRequestSerializer
from dashboard.services.images import confirm_upload, delete_image, generate_upload_authorization

logger = logging.getLogger(__name__)


class ImageUploadUrlView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def post(self, request):
        serializer = UploadRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        try:
            result = generate_upload_authorization(
                d["product_type"], d["product_id"], d["sort_order"], d["content_type"]
            )
        except ValueError as e:
            return Response(
                {"detail": str(e), "code": "INVALID_UPLOAD_REQUEST"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except (ClientError, BotoCoreError):
            logger.exception(
                "Storage error generating upload URL (product_type=%s product_id=%s slot=%s)",
                d.get("product_type"),
                d.get("product_id"),
                d.get("sort_order"),
            )
            return Response(
                {"detail": "Could not prepare image upload. Please try again.", "code": "STORAGE_UNAVAILABLE"},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except Exception:
            logger.exception(
                "Unexpected error generating upload URL (product_type=%s product_id=%s slot=%s)",
                d.get("product_type"),
                d.get("product_id"),
                d.get("sort_order"),
            )
            return Response(
                {"detail": "Could not prepare image upload. Please try again.", "code": "UPLOAD_URL_FAILED"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        return Response(result, status=status.HTTP_200_OK)


class ImageConfirmView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def post(self, request):
        serializer = ConfirmUploadSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        d = serializer.validated_data
        try:
            result, is_new = confirm_upload(
                d["product_type"], d["product_id"], d["sort_order"], d["object_key"], d["content_type"]
            )
        except ValueError as e:
            return Response(
                {"detail": str(e), "code": "INVALID_UPLOAD_CONFIRMATION"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        except (ClientError, BotoCoreError):
            logger.exception(
                "Storage error confirming upload (product_type=%s product_id=%s slot=%s)",
                d.get("product_type"),
                d.get("product_id"),
                d.get("sort_order"),
            )
            return Response(
                {"detail": "Could not confirm image upload. Please try again.", "code": "STORAGE_UNAVAILABLE"},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except Exception:
            logger.exception(
                "Unexpected error confirming upload (product_type=%s product_id=%s slot=%s)",
                d.get("product_type"),
                d.get("product_id"),
                d.get("sort_order"),
            )
            return Response(
                {"detail": "Could not confirm image upload. Please try again.", "code": "IMAGE_UPLOAD_FAILED"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        http_status = status.HTTP_201_CREATED if is_new else status.HTTP_200_OK
        return Response(result, status=http_status)


class ImageDeleteView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def delete(self, request, pk):
        product_type = request.query_params.get("product_type")
        if product_type not in ("plant", "pot"):
            return Response(
                {"detail": "product_type query param must be 'plant' or 'pot'.", "code": "INVALID_PRODUCT_TYPE"},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            delete_image(pk, product_type)
        except ValueError as e:
            return Response({"detail": str(e), "code": "IMAGE_NOT_FOUND"}, status=status.HTTP_404_NOT_FOUND)
        except (ClientError, BotoCoreError):
            # DB row deletion happens first in service; storage cleanup failure is logged there.
            logger.exception("Storage error deleting image (image_id=%s product_type=%s)", pk, product_type)
            return Response(
                {"detail": "Image was removed, but storage cleanup failed. Please retry if needed.", "code": "STORAGE_DELETE_FAILED"},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        except Exception:
            logger.exception("Unexpected error deleting image (image_id=%s product_type=%s)", pk, product_type)
            return Response(
                {"detail": "Could not delete image. Please try again.", "code": "IMAGE_DELETE_FAILED"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        return Response(status=status.HTTP_204_NO_CONTENT)
