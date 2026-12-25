from rest_framework import serializers
from django.core.files.storage import default_storage
from .models import PlantType, Plant, Pot, PlantImage, PotImage


class PlantTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PlantType
        fields = ['name', 'slug']


class CatalogImageSerializer(serializers.ModelSerializer):
    image = serializers.SerializerMethodField()

    def get_image(self, obj):
        if not obj.image:
            return ""
        return default_storage.url(str(obj.image))


class PlantImageSerializer(CatalogImageSerializer):
    class Meta:
        model = PlantImage
        fields = ['id', 'image', 'sort_order']


class PotImageSerializer(CatalogImageSerializer):
    class Meta:
        model = PotImage
        fields = ['id', 'image', 'sort_order']


class SuggestedPotListSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pot
        fields = ['name', 'slug']


class SuggestedPotDetailSerializer(serializers.ModelSerializer):
    images = PotImageSerializer(read_only=True, many=True)

    class Meta:
        model = Pot
        fields = [
            'id', 'name', 'local_name', 'slug',
            'price', 'size_m', 'description', 'in_stock', 'featured', 'images',
        ]


class PlantListSerializer(serializers.ModelSerializer):
    type = PlantTypeSerializer(read_only=True)
    suggested_pots = SuggestedPotListSerializer(read_only=True, many=True)
    images = PlantImageSerializer(read_only=True, many=True)

    class Meta:
        model = Plant
        fields = [
            'id', 'name', 'local_name', 'slug',
            'price', 'size_m', 'description',
            'in_stock', 'featured', 'pot_included',
            'type', 'suggested_pots', 'images', 'updated_at',
        ]


class PlantDetailSerializer(serializers.ModelSerializer):
    type = PlantTypeSerializer(read_only=True)
    suggested_pots = SuggestedPotDetailSerializer(read_only=True, many=True)
    images = PlantImageSerializer(read_only=True, many=True)

    class Meta:
        model = Plant
        fields = [
            'id', 'name', 'local_name', 'slug',
            'price', 'size_m', 'description',
            'in_stock', 'featured', 'pot_included',
            'type', 'suggested_pots', 'images', 'updated_at',
        ]


class PotSerializer(serializers.ModelSerializer):
    images = PotImageSerializer(read_only=True, many=True)

    class Meta:
        model = Pot
        fields = [
            'id', 'name', 'local_name', 'slug',
            'price', 'size_m', 'description',
            'in_stock', 'featured', 'images', 'updated_at',
        ]
