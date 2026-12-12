from rest_framework import serializers

ALLOWED_CONTENT_TYPES = ["image/webp", "image/jpeg", "image/png"]
PRODUCT_TYPES = ["plant", "pot"]


class UploadRequestSerializer(serializers.Serializer):
    product_type = serializers.ChoiceField(choices=PRODUCT_TYPES)
    product_id = serializers.IntegerField(min_value=1)
    sort_order = serializers.IntegerField(min_value=0, max_value=2)
    content_type = serializers.ChoiceField(choices=ALLOWED_CONTENT_TYPES)


class UploadResponseSerializer(serializers.Serializer):
    upload_url = serializers.URLField()
    object_key = serializers.CharField()
    expires_in = serializers.IntegerField()


class ConfirmUploadSerializer(serializers.Serializer):
    product_type = serializers.ChoiceField(choices=PRODUCT_TYPES)
    product_id = serializers.IntegerField(min_value=1)
    sort_order = serializers.IntegerField(min_value=0, max_value=2)
    object_key = serializers.CharField(max_length=512)
    content_type = serializers.ChoiceField(choices=ALLOWED_CONTENT_TYPES)

    def validate(self, data):
        expected_prefix = f"{data['product_type']}s/{data['product_type']}-{data['product_id']}/"
        if not data["object_key"].startswith(expected_prefix):
            raise serializers.ValidationError(
                {"object_key": "object_key does not match the expected product path."}
            )
        return data
