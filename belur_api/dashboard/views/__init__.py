import logging

from django.contrib.auth import authenticate, login, logout
from django.db import models
from django.db.models import Count, Q
from django.middleware.csrf import get_token
from django.views.decorators.csrf import csrf_protect, ensure_csrf_cookie
from django.utils.decorators import method_decorator
from django.shortcuts import get_object_or_404
from datetime import date
from itertools import chain
from operator import attrgetter
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import AllowAny
from rest_framework.authentication import SessionAuthentication
from rest_framework.pagination import PageNumberPagination

logger = logging.getLogger(__name__)

from catalog.models import Plant, PlantType, Pot
from inquiries.models import Inquiry
from shop.models import ContactMessage, ShopSettings
from dashboard.permissions import IsSuperUser
from dashboard.serializers.auth import AdminLoginSerializer, AdminUserSerializer
from dashboard.serializers.plant_types import PlantTypeSerializer
from dashboard.serializers.plants import AdminPlantSerializer
from dashboard.serializers.pots import AdminPotSerializer
from dashboard.serializers.inquiries import AdminInquiryListSerializer, AdminInquiryDetailSerializer, AdminInquiryUpdateSerializer
from dashboard.serializers.messages import AdminMessageListSerializer, AdminMessageDetailSerializer, AdminMessageUpdateSerializer
from dashboard.serializers.shop_settings import ShopSettingsSerializer
from dashboard.services.plant_types import create_plant_type, update_plant_type, delete_plant_type
from dashboard.services.plants import create_plant, update_plant, delete_plant
from dashboard.services.pots import create_pot, update_pot, delete_pot
from dashboard.services.inquiries import update_inquiry
from dashboard.services.messages import update_message
from dashboard.services.shop_settings import get_shop_settings, update_shop_settings


class CSRFView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @method_decorator(ensure_csrf_cookie)
    def get(self, request):
        return Response({"csrfToken": get_token(request)})


class LoginView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    @method_decorator(csrf_protect)
    def post(self, request):
        serializer = AdminLoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = authenticate(
            request,
            username=serializer.validated_data["username"],
            password=serializer.validated_data["password"],
        )
        if not user or not user.is_active or not user.is_superuser:
            return Response(
                {"detail": "Invalid username or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        login(request, user)
        return Response({
            "message": "Login successful.",
            "user": AdminUserSerializer(user).data,
            "csrfToken": get_token(request),
        })


class MeView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        return Response(AdminUserSerializer(request.user).data)


class LogoutView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def post(self, request):
        logout(request)
        return Response({"message": "Logout successful."})


class PlantTypeListView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        qs = PlantType.objects.order_by("sort_order", "name")
        return Response(PlantTypeSerializer(qs, many=True).data)

    def post(self, request):
        serializer = PlantTypeSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = create_plant_type(
            name=serializer.validated_data["name"],
            sort_order=serializer.validated_data.get("sort_order", 0),
        )
        return Response(PlantTypeSerializer(instance).data, status=status.HTTP_201_CREATED)


class PlantTypeDetailView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request, pk):
        instance = get_object_or_404(PlantType, pk=pk)
        return Response(PlantTypeSerializer(instance).data)

    def patch(self, request, pk):
        instance = get_object_or_404(PlantType, pk=pk)
        serializer = PlantTypeSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = update_plant_type(
            instance,
            name=serializer.validated_data.get("name"),
            sort_order=serializer.validated_data.get("sort_order"),
        )
        return Response(PlantTypeSerializer(instance).data)

    def delete(self, request, pk):
        instance = get_object_or_404(PlantType, pk=pk)
        delete_plant_type(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)


BOOL_PARAMS = {"true": True, "false": False}


def _parse_bool(value: str, param: str):
    if value.lower() not in BOOL_PARAMS:
        raise ValidationError({param: "Must be 'true' or 'false'."})
    return BOOL_PARAMS[value.lower()]


def _parse_date(value: str, param: str) -> date:
    try:
        return date.fromisoformat(value)
    except ValueError:
        raise ValidationError({param: "Must be a valid date in YYYY-MM-DD format."})


class AdminPagination(PageNumberPagination):
    page_size = 25
    page_size_query_param = "page_size"
    max_page_size = 100


class PlantListView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        qs = Plant.objects.select_related("type").prefetch_related("suggested_pots", "images").order_by("sort_order", "-created_at")
        if (pub := request.query_params.get("is_published")) is not None:
            qs = qs.filter(is_published=_parse_bool(pub, "is_published"))
        if (stock := request.query_params.get("in_stock")) is not None:
            qs = qs.filter(in_stock=_parse_bool(stock, "in_stock"))
        if (feat := request.query_params.get("featured")) is not None:
            qs = qs.filter(featured=_parse_bool(feat, "featured"))
        if (type_id := request.query_params.get("type")) is not None:
            if not type_id.isdigit():
                raise ValidationError({"type": "Must be a valid integer."})
            qs = qs.filter(type_id=type_id)
        if (search := request.query_params.get("search")):
            qs = qs.filter(models.Q(name__icontains=search) | models.Q(local_name__icontains=search))
        order_map = {"name": "name", "-name": "-name", "price": "price", "-price": "-price",
                     "created_at": "created_at", "-created_at": "-created_at",
                     "sort_order": "sort_order", "-sort_order": "-sort_order"}
        if (order := request.query_params.get("ordering")) and order in order_map:
            qs = qs.order_by(order_map[order])
        return Response(AdminPlantSerializer(qs, many=True).data)

    def post(self, request):
        serializer = AdminPlantSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = create_plant(serializer.validated_data)
        return Response(AdminPlantSerializer(instance).data, status=status.HTTP_201_CREATED)


class PlantDetailView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request, pk):
        instance = get_object_or_404(Plant.objects.select_related("type").prefetch_related("suggested_pots", "images"), pk=pk)
        return Response(AdminPlantSerializer(instance).data)

    def patch(self, request, pk):
        instance = get_object_or_404(Plant, pk=pk)
        serializer = AdminPlantSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = update_plant(instance, serializer.validated_data)
        instance.refresh_from_db()
        return Response(AdminPlantSerializer(instance).data)

    def delete(self, request, pk):
        instance = get_object_or_404(Plant, pk=pk)
        delete_plant(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)


class PotListView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        qs = Pot.objects.prefetch_related("images").order_by("sort_order", "-created_at")
        if (pub := request.query_params.get("is_published")) is not None:
            qs = qs.filter(is_published=_parse_bool(pub, "is_published"))
        if (stock := request.query_params.get("in_stock")) is not None:
            qs = qs.filter(in_stock=_parse_bool(stock, "in_stock"))
        if (feat := request.query_params.get("featured")) is not None:
            qs = qs.filter(featured=_parse_bool(feat, "featured"))
        if (search := request.query_params.get("search")):
            qs = qs.filter(models.Q(name__icontains=search) | models.Q(local_name__icontains=search))
        order_map = {"name": "name", "-name": "-name", "price": "price", "-price": "-price",
                     "created_at": "created_at", "-created_at": "-created_at",
                     "sort_order": "sort_order", "-sort_order": "-sort_order"}
        if (order := request.query_params.get("ordering")) and order in order_map:
            qs = qs.order_by(order_map[order])
        return Response(AdminPotSerializer(qs, many=True).data)

    def post(self, request):
        serializer = AdminPotSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instance = create_pot(serializer.validated_data)
        return Response(AdminPotSerializer(instance).data, status=status.HTTP_201_CREATED)


class PotDetailView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request, pk):
        instance = get_object_or_404(Pot.objects.prefetch_related("images"), pk=pk)
        return Response(AdminPotSerializer(instance).data)

    def patch(self, request, pk):
        instance = get_object_or_404(Pot, pk=pk)
        serializer = AdminPotSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = update_pot(instance, serializer.validated_data)
        return Response(AdminPotSerializer(instance).data)

    def delete(self, request, pk):
        instance = get_object_or_404(Pot, pk=pk)
        delete_pot(instance)
        return Response(status=status.HTTP_204_NO_CONTENT)


class InquiryListView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        qs = Inquiry.objects.order_by("-created_at")
        if (handled := request.query_params.get("is_handled")) is not None:
            qs = qs.filter(is_handled=_parse_bool(handled, "is_handled"))
        if (channel := request.query_params.get("channel")) is not None:
            if channel not in ("whatsapp", "telegram"):
                raise ValidationError({"channel": "Must be 'whatsapp' or 'telegram'."})
            qs = qs.filter(channel=channel)
        date_from = request.query_params.get("date_from")
        date_to = request.query_params.get("date_to")
        if date_from:
            date_from = _parse_date(date_from, "date_from")
        if date_to:
            date_to = _parse_date(date_to, "date_to")
        if date_from and date_to and date_from > date_to:
            raise ValidationError({"date_from": "date_from must not be later than date_to."})
        if date_from:
            qs = qs.filter(created_at__date__gte=date_from)
        if date_to:
            qs = qs.filter(created_at__date__lte=date_to)
        if (search := request.query_params.get("search")):
            qs = qs.filter(reference__icontains=search)
        paginator = AdminPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(AdminInquiryListSerializer(page, many=True).data)


class InquiryDetailView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request, pk):
        instance = get_object_or_404(Inquiry.objects.prefetch_related("items"), pk=pk)
        return Response(AdminInquiryDetailSerializer(instance).data)

    def patch(self, request, pk):
        instance = get_object_or_404(Inquiry, pk=pk)
        serializer = AdminInquiryUpdateSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = update_inquiry(instance, serializer.validated_data["is_handled"])
        return Response(AdminInquiryDetailSerializer(instance).data)


class MessageListView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        qs = ContactMessage.objects.order_by("-created_at")
        if (handled := request.query_params.get("is_handled")) is not None:
            qs = qs.filter(is_handled=_parse_bool(handled, "is_handled"))
        if (search := request.query_params.get("search")):
            qs = qs.filter(models.Q(name__icontains=search) | models.Q(phone__icontains=search))
        if (order := request.query_params.get("ordering")) is not None:
            if order not in ("created_at", "-created_at"):
                raise ValidationError({"ordering": "Must be 'created_at' or '-created_at'."})
            qs = qs.order_by(order)
        paginator = AdminPagination()
        page = paginator.paginate_queryset(qs, request)
        return paginator.get_paginated_response(AdminMessageListSerializer(page, many=True).data)


class MessageDetailView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request, pk):
        instance = get_object_or_404(ContactMessage, pk=pk)
        return Response(AdminMessageDetailSerializer(instance).data)

    def patch(self, request, pk):
        instance = get_object_or_404(ContactMessage, pk=pk)
        serializer = AdminMessageUpdateSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = update_message(instance, serializer.validated_data["is_handled"])
        return Response(AdminMessageDetailSerializer(instance).data)


class DashboardOverviewView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        plant_stats = Plant.objects.aggregate(
            total=Count("id"),
            published=Count("id", filter=Q(is_published=True)),
            unpublished=Count("id", filter=Q(is_published=False)),
            in_stock_count=Count("id", filter=Q(in_stock=True)),
            out_of_stock_count=Count("id", filter=Q(in_stock=False)),
        )
        plant_stats = {
            "total": plant_stats["total"],
            "published": plant_stats["published"],
            "unpublished": plant_stats["unpublished"],
            "in_stock": plant_stats["in_stock_count"],
            "out_of_stock": plant_stats["out_of_stock_count"],
        }
        pot_stats = Pot.objects.aggregate(
            total=Count("id"),
            published=Count("id", filter=Q(is_published=True)),
            unpublished=Count("id", filter=Q(is_published=False)),
            in_stock_count=Count("id", filter=Q(in_stock=True)),
            out_of_stock_count=Count("id", filter=Q(in_stock=False)),
        )
        pot_stats = {
            "total": pot_stats["total"],
            "published": pot_stats["published"],
            "unpublished": pot_stats["unpublished"],
            "in_stock": pot_stats["in_stock_count"],
            "out_of_stock": pot_stats["out_of_stock_count"],
        }
        inquiry_stats = Inquiry.objects.aggregate(
            total=Count("id"),
            handled=Count("id", filter=Q(is_handled=True)),
            pending=Count("id", filter=Q(is_handled=False)),
        )
        message_stats = ContactMessage.objects.aggregate(
            total=Count("id"),
            handled=Count("id", filter=Q(is_handled=True)),
            pending=Count("id", filter=Q(is_handled=False)),
        )

        recent_inquiries = Inquiry.objects.order_by("-created_at").values(
            "id", "reference", "is_handled", "created_at"
        )[:10]
        recent_messages = ContactMessage.objects.order_by("-created_at").values(
            "id", "name", "is_handled", "created_at"
        )[:10]

        activity = sorted(
            chain(
                [{"type": "inquiry", "id": i["id"], "reference": i["reference"], "is_handled": i["is_handled"], "created_at": i["created_at"]} for i in recent_inquiries],
                [{"type": "message", "id": m["id"], "name": m["name"], "is_handled": m["is_handled"], "created_at": m["created_at"]} for m in recent_messages],
            ),
            key=lambda x: x["created_at"],
            reverse=True,
        )[:10]

        return Response({
            "plants": plant_stats,
            "pots": pot_stats,
            "plant_types": PlantType.objects.count(),
            "inquiries": inquiry_stats,
            "messages": message_stats,
            "recent_activity": activity,
        })


class ShopSettingsView(APIView):
    authentication_classes = [SessionAuthentication]
    permission_classes = [IsSuperUser]

    def get(self, request):
        instance = get_shop_settings()
        return Response(ShopSettingsSerializer(instance).data)

    def patch(self, request):
        instance = get_shop_settings()
        serializer = ShopSettingsSerializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        instance = update_shop_settings(instance, serializer.validated_data)
        return Response(ShopSettingsSerializer(instance).data)
