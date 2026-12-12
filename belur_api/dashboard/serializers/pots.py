from decimal import Decimal
from rest_framework import serializers
from catalog.models import Pot


class AdminPotSerializer(serializers.ModelSerializer):
    sort_order = serializers.IntegerField(min_value=0, required=False, default=0)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"))
    images = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = Pot
        fields = [
            "id", "name", "local_name", "slug",
            "price", "size_m", "description",
            "in_stock", "featured", "is_published",
            "sort_order", "created_at", "updated_at", "images",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]

    def get_images(self, obj):
        return [
            {"id": img.id, "sort_order": img.sort_order, "url": img.image.url}
            for img in obj.images.all()
        ]
