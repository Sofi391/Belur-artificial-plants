from rest_framework import serializers
from shop.models import ContactMessage


class AdminMessageListSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "phone", "is_handled", "created_at"]


class AdminMessageDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["id", "name", "phone", "message", "is_handled", "created_at", "updated_at"]


class AdminMessageUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = ContactMessage
        fields = ["is_handled"]
