import logging
from botocore.exceptions import BotoCoreError, ClientError
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.authentication import SessionAuthentication

from dashboard.permissions import IsSuperUser
from dashboard.serializers.images import UploadRequestSerializer, ConfirmUploadSerializer
from dashboard.services.images import generate_upload_authorization, confirm_upload, delete_image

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
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except (ClientError, BotoCoreError):
            logger.exception("R2 error generating presigned URL")
            return Response({"detail": "Storage service error."}, status=status.HTTP_502_BAD_GATEWAY)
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
            return Response({"detail": str(e)}, status=status.HTTP_400_BAD_REQUEST)
        except (ClientError, BotoCoreError):
            logger.exception("R2 error during upload confirmation")
            return Response({"detail": "Storage service error."}, status=status.HTTP_502_BAD_GATEWAY)
        http_status = status.HTTP_201_CREATED if is_new else status.HTTP_200_OK
        return Response(result, status=http_status)


class ImageDeleteView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def delete(self, request, pk):
        product_type = request.query_params.get("product_type")
        if product_type not in ("plant", "pot"):
            return Response(
                {"detail": "product_type query param must be 'plant' or 'pot'."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            delete_image(pk, product_type)
        except ValueError as e:
            return Response({"detail": str(e)}, status=status.HTTP_404_NOT_FOUND)
        return Response(status=status.HTTP_204_NO_CONTENT)
