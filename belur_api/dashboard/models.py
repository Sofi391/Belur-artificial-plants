from django.db import models
from django.utils import timezone


class PendingImageUpload(models.Model):
    object_key = models.CharField(max_length=512, unique=True)
    product_type = models.CharField(max_length=10)  # "plant" or "pot"
    product_id = models.PositiveIntegerField()
    sort_order = models.PositiveSmallIntegerField()
    content_type = models.CharField(max_length=20)
    is_confirmed = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    expires_at = models.DateTimeField()

    class Meta:
        indexes = [models.Index(fields=["object_key", "is_confirmed"])]

    def is_expired(self) -> bool:
        return timezone.now() >= self.expires_at
