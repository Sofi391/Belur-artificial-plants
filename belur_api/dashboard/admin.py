from django.contrib import admin
from .models import PendingImageUpload


@admin.register(PendingImageUpload)
class PendingImageUploadAdmin(admin.ModelAdmin):
    list_display = ["object_key", "product_type", "product_id", "sort_order", "content_type", "is_confirmed", "created_at", "expires_at"]
    list_filter = ["product_type", "is_confirmed", "content_type"]
    search_fields = ["object_key"]
    readonly_fields = ["object_key", "product_type", "product_id", "sort_order", "content_type", "created_at", "expires_at"]
    ordering = ["-created_at"]
