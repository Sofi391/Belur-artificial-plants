from rest_framework import serializers
from catalog.models import PlantType


class PlantTypeSerializer(serializers.ModelSerializer):
    sort_order = serializers.IntegerField(min_value=0, required=False, default=0)

    class Meta:
        model = PlantType
        fields = ["id", "name", "slug", "sort_order"]
        read_only_fields = ["id", "slug"]
