from decimal import Decimal
from rest_framework import serializers
from catalog.models import Plant, PlantType, Pot


class AdminPlantSerializer(serializers.ModelSerializer):
    type_id = serializers.PrimaryKeyRelatedField(
        queryset=PlantType.objects.all(), source="type", write_only=True
    )
    suggested_pot_ids = serializers.PrimaryKeyRelatedField(
        queryset=Pot.objects.filter(is_published=True),
        source="suggested_pots", many=True, write_only=True, required=False,
    )
    type = serializers.SerializerMethodField(read_only=True)
    suggested_pots = serializers.SerializerMethodField(read_only=True)
    images = serializers.SerializerMethodField(read_only=True)
    sort_order = serializers.IntegerField(min_value=0, required=False, default=0)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0.01"))
    size_m = serializers.DecimalField(max_digits=4, decimal_places=2, min_value=Decimal("0.01"), required=False, allow_null=True)

    class Meta:
        model = Plant
        fields = [
            "id", "name", "local_name", "slug",
            "type", "type_id",
            "price", "size_m", "description",
            "in_stock", "featured", "is_published", "first_published_at",
            "pot_included", "suggested_pots", "suggested_pot_ids",
            "sort_order", "created_at", "updated_at", "images",
        ]
        read_only_fields = ["id", "slug", "first_published_at", "created_at", "updated_at"]

    def get_type(self, obj):
        return {"id": obj.type_id, "name": obj.type.name, "slug": obj.type.slug}

    def get_suggested_pots(self, obj):
        return [
            {"id": p.id, "name": p.name, "slug": p.slug, "price": str(p.price), "in_stock": p.in_stock}
            for p in obj.suggested_pots.all()
        ]

    def get_images(self, obj):
        return [
            {"id": img.id, "sort_order": img.sort_order, "url": img.image.url}
            for img in obj.images.all()
        ]
