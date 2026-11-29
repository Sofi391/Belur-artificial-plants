from django.db import transaction
from shop.models import ShopSettings, OpeningHours


def get_shop_settings() -> ShopSettings:
    return ShopSettings.objects.prefetch_related("hours").get_or_create(pk=1)[0]


@transaction.atomic
def update_shop_settings(instance: ShopSettings, data: dict) -> ShopSettings:
    hours_data = data.pop("hours", None)

    for attr, value in data.items():
        setattr(instance, attr, value)
    instance.save()

    if hours_data is not None:
        for h in hours_data:
            OpeningHours.objects.update_or_create(
                settings=instance,
                weekday=h["weekday"],
                defaults={"opens": h.get("opens"), "closes": h.get("closes")},
            )

    return ShopSettings.objects.prefetch_related("hours").get(pk=instance.pk)
