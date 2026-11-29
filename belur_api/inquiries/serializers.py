from rest_framework import serializers
from .models import Inquiry, InquiryItem


class InquiryItemSerializer(serializers.ModelSerializer):
    product_url = serializers.SerializerMethodField()

    class Meta:
        model = InquiryItem
        fields = ["kind", "name", "slug", "quantity", "unit_price", "product_url"]

    def get_product_url(self, obj):
        base = self.context.get("frontend_url", "")
        prefix = "plants" if obj.kind == "plant" else "pots"
        return f"{base}/{prefix}/{obj.slug}" if obj.slug else ""


class InquiryPublicSerializer(serializers.ModelSerializer):
    items = InquiryItemSerializer(many=True, read_only=True)

    class Meta:
        model = Inquiry
        fields = ["reference", "channel", "total", "item_count", "created_at", "items"]


class InquiryCreateSerializer(serializers.Serializer):
    channel = serializers.ChoiceField(choices=["whatsapp", "telegram"])
    items = serializers.ListField(
        child=serializers.DictField(),
        min_length=1,
        max_length=20,
    )
