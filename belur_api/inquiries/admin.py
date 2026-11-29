from django.contrib import admin
from django.utils.html import format_html
from .models import Inquiry, InquiryItem


class InquiryItemInline(admin.TabularInline):
    model = InquiryItem
    extra = 0
    readonly_fields = ["kind", "name", "slug", "unit_price", "quantity", "plant", "pot"]
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


@admin.register(Inquiry)
class InquiryAdmin(admin.ModelAdmin):
    list_display = ["reference", "created_at", "channel", "item_count", "total", "is_handled", "public_link"]
    list_filter = ["channel", "is_handled", "created_at"]
    search_fields = ["reference", "items__name"]
    readonly_fields = ["reference", "public_token", "channel", "total", "item_count", "created_at", "updated_at", "public_link"]
    fields = ["reference", "public_link", "channel", "total", "item_count", "is_handled", "created_at", "updated_at"]
    inlines = [InquiryItemInline]
    ordering = ["-created_at"]

    @admin.display(description="Public link")
    def public_link(self, obj):
        import os
        base = os.environ.get("FRONTEND_URL", "https://belur.com")
        url = f"{base}/inquiry/{obj.public_token}"
        return format_html('<a href="{}" target="_blank">{}</a>', url, url)
