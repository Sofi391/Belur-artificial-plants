from rest_framework import serializers
from inquiries.models import Inquiry, InquiryItem


class AdminInquiryItemSerializer(serializers.ModelSerializer):
    product_url = serializers.SerializerMethodField()

    class Meta:
        model = InquiryItem
        fields = ["id", "kind", "name", "slug", "unit_price", "quantity", "product_url"]

    def get_product_url(self, obj):
        if obj.slug:
            kind = "plants" if obj.kind == "plant" else "pots"
            return f"/{kind}/{obj.slug}/"
        return None


class AdminInquiryListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Inquiry
        fields = ["id", "reference", "channel", "total", "item_count", "is_handled", "created_at"]


class AdminInquiryDetailSerializer(serializers.ModelSerializer):
    items = AdminInquiryItemSerializer(many=True, read_only=True)

    class Meta:
        model = Inquiry
        fields = ["id", "reference", "channel", "total", "item_count", "is_handled", "created_at", "items"]


class AdminInquiryUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Inquiry
        fields = ["is_handled"]
