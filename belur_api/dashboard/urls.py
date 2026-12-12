from django.urls import path
from .views import (
    CSRFView, LoginView, MeView, LogoutView,
    PlantTypeListView, PlantTypeDetailView,
    PlantListView, PlantDetailView,
    PotListView, PotDetailView,
    InquiryListView, InquiryDetailView,
    MessageListView, MessageDetailView,
    DashboardOverviewView,
    ShopSettingsView,
)
from .views.images import ImageUploadUrlView, ImageConfirmView, ImageDeleteView

urlpatterns = [
    path("auth/csrf/", CSRFView.as_view()),
    path("auth/login/", LoginView.as_view()),
    path("auth/me/", MeView.as_view()),
    path("auth/logout/", LogoutView.as_view()),

    path("admin/dashboard/", DashboardOverviewView.as_view(), name="admin-dashboard"),

    path("admin/plant-types/", PlantTypeListView.as_view(), name="admin-plant-type-list"),
    path("admin/plant-types/<int:pk>/", PlantTypeDetailView.as_view(), name="admin-plant-type-detail"),

    path("admin/plants/", PlantListView.as_view(), name="admin-plant-list"),
    path("admin/plants/<int:pk>/", PlantDetailView.as_view(), name="admin-plant-detail"),

    path("admin/pots/", PotListView.as_view(), name="admin-pot-list"),
    path("admin/pots/<int:pk>/", PotDetailView.as_view(), name="admin-pot-detail"),

    path("admin/inquiries/", InquiryListView.as_view(), name="admin-inquiry-list"),
    path("admin/inquiries/<int:pk>/", InquiryDetailView.as_view(), name="admin-inquiry-detail"),

    path("admin/messages/", MessageListView.as_view(), name="admin-message-list"),
    path("admin/messages/<int:pk>/", MessageDetailView.as_view(), name="admin-message-detail"),

    path("admin/shop-settings/", ShopSettingsView.as_view(), name="admin-shop-settings"),

    path("admin/images/upload-url/", ImageUploadUrlView.as_view(), name="admin-image-upload-url"),
    path("admin/images/confirm/", ImageConfirmView.as_view(), name="admin-image-confirm"),
    path("admin/images/<int:pk>/", ImageDeleteView.as_view(), name="admin-image-delete"),
]
