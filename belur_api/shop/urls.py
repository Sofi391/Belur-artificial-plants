from django.urls import path
from .views import shop_settings, contact_submit

urlpatterns = [
    path('shop/', shop_settings, name='shop-settings'),
    path('contact/', contact_submit, name='contact-submit'),
]
