from rest_framework import serializers
from .models import ShopSettings, OpeningHours, ContactMessage
from .utils import WEEKDAY_NAMES


class OpeningHoursSerializer(serializers.ModelSerializer):
    """Serializer for opening hours, returns weekday name and time ranges."""
    
    weekday_name = serializers.SerializerMethodField()
    
    class Meta:
        model = OpeningHours
        fields = ['weekday', 'weekday_name', 'opens', 'closes']
    
    def get_weekday_name(self, obj):
        return WEEKDAY_NAMES[obj.weekday]


class ShopSettingsSerializer(serializers.ModelSerializer):
    """Public-facing serializer for shop settings with nested opening hours."""
    
    hours = OpeningHoursSerializer(many=True, read_only=True)
    
    class Meta:
        model = ShopSettings
        fields = [
            'shop_name',
            'phone',
            'whatsapp_number',
            'telegram_username',
            'address_text',
            'landmark_directions',
            'map_url',
            'latitude',
            'longitude',
            'storefront_photo',
            'hours_note',
            'instagram_url',
            'tiktok_url',
            'telegram_channel_url',
            'hours',
        ]


class ContactMessageSerializer(serializers.ModelSerializer):
    """Public-facing serializer for contact form submissions."""
    
    def validate_name(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError('Name is required.')
        return value.strip()
    
    def validate_phone(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError('Phone is required.')
        return value.strip()
    
    def validate_message(self, value):
        if not value or not value.strip():
            raise serializers.ValidationError('Message is required.')
        return value.strip()
    
    class Meta:
        model = ContactMessage
        fields = ['name', 'phone', 'message']
        extra_kwargs = {
            'name': {
                'required': True,
                'max_length': 80,
                'error_messages': {
                    'required': 'Name is required.',
                    'max_length': 'Name must not exceed 80 characters.'
                }
            },
            'phone': {
                'required': True,
                'max_length': 20,
                'error_messages': {
                    'required': 'Phone is required.',
                    'max_length': 'Phone must not exceed 20 characters.'
                }
            },
            'message': {
                'required': True,
                'max_length': 1000,
                'error_messages': {
                    'required': 'Message is required.',
                    'max_length': 'Message must not exceed 1000 characters.'
                }
            },
        }
