from rest_framework import serializers
from catalog.models import Pot


class AdminPotSerializer(serializers.ModelSerializer):
    sort_order = serializers.IntegerField(min_value=0, required=False, default=0)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=0.01)

    class Meta:
        model = Pot
        fields = [
            "id", "name", "local_name", "slug",
            "price", "size_m", "description",
            "in_stock", "featured", "is_published",
            "sort_order", "created_at", "updated_at",
        ]
        read_only_fields = ["id", "slug", "created_at", "updated_at"]
