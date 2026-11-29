from rest_framework import serializers
from shop.models import ShopSettings, OpeningHours


class OpeningHoursSerializer(serializers.ModelSerializer):
    class Meta:
        model = OpeningHours
        fields = ["weekday", "opens", "closes"]

    def validate(self, data):
        opens = data.get("opens")
        closes = data.get("closes")
        if (opens is None) != (closes is None):
            raise serializers.ValidationError("Both opens and closes must be set, or both must be null (closed).")
        if opens and closes and opens >= closes:
            raise serializers.ValidationError("opens must be earlier than closes.")
        return data


class ShopSettingsSerializer(serializers.ModelSerializer):
    hours = OpeningHoursSerializer(many=True, required=False)

    class Meta:
        model = ShopSettings
        fields = [
            "id", "shop_name", "phone", "whatsapp_number", "telegram_username",
            "address_text", "landmark_directions", "map_url",
            "latitude", "longitude", "hours_note",
            "instagram_url", "tiktok_url", "telegram_channel_url",
            "hours", "updated_at",
        ]
        read_only_fields = ["id", "updated_at"]

    def validate_hours(self, value):
        weekdays = [h["weekday"] for h in value]
        if len(weekdays) != len(set(weekdays)):
            raise serializers.ValidationError("Duplicate weekdays are not allowed.")
        if any(w < 0 or w > 6 for w in weekdays):
            raise serializers.ValidationError("Weekday must be between 0 (Monday) and 6 (Sunday).")
        return value
