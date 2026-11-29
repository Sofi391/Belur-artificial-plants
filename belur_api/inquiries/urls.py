from django.urls import path
from .views import InquiryCreateView, InquiryPublicView

urlpatterns = [
    path("inquiries/", InquiryCreateView.as_view(), name="inquiry-create"),
    path("inquiries/<uuid:token>/", InquiryPublicView.as_view(), name="inquiry-public"),
]
