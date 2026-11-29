import uuid
from django.db import models
from django.db.models import Q
from catalog.models import Timestamped


class Inquiry(Timestamped):
    CHANNEL_CHOICES = [("whatsapp", "WhatsApp"), ("telegram", "Telegram")]

    # Human-readable reference for the shop owner (BEL-2026-000001)
    reference = models.CharField(max_length=20, unique=True, editable=False)
    # UUID used as the public access token — never expose the DB id
    public_token = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)

    channel = models.CharField(max_length=10, choices=CHANNEL_CHOICES)
    total = models.DecimalField(max_digits=12, decimal_places=2)
    item_count = models.PositiveSmallIntegerField()
    is_handled = models.BooleanField(default=False)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return self.reference


class InquiryItem(models.Model):
    KIND_CHOICES = [("plant", "Plant"), ("pot", "Pot")]
    inquiry = models.ForeignKey(Inquiry, on_delete=models.CASCADE, related_name="items")
    kind = models.CharField(max_length=5, choices=KIND_CHOICES)

    plant = models.ForeignKey("catalog.Plant", null=True, blank=True, on_delete=models.SET_NULL)
    pot = models.ForeignKey("catalog.Pot", null=True, blank=True, on_delete=models.SET_NULL)

    # Snapshot — survives price changes and product deletions
    name = models.CharField(max_length=120)
    slug = models.CharField(max_length=140, blank=True)
    unit_price = models.DecimalField(max_digits=10, decimal_places=2)
    quantity = models.PositiveSmallIntegerField(default=1)

    class Meta:
        constraints = [
            models.CheckConstraint(
                condition=Q(quantity__gte=1, quantity__lte=99), name="inqitem_qty_range"
            ),
            models.CheckConstraint(
                condition=~(Q(plant__isnull=False) & Q(pot__isnull=False)),
                name="inqitem_not_both",
            ),
        ]
