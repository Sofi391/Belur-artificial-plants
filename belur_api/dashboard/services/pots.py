from django.utils import timezone
from django.db import transaction
from catalog.models import Pot
from .common import make_unique_slug


@transaction.atomic
def create_pot(data: dict) -> Pot:
    data = dict(data)
    is_published = data.get("is_published", False)

    pot = Pot.objects.create(**data, slug=make_unique_slug(data["name"], Pot))
    if is_published:
        pot.first_published_at = timezone.now()
        pot.save(update_fields=["first_published_at"])
    return pot


@transaction.atomic
def update_pot(instance: Pot, data: dict) -> Pot:
    data = dict(data)
    update_fields = []

    new_name = data.get("name")
    if new_name and new_name != instance.name and not instance.first_published_at:
        instance.slug = make_unique_slug(new_name, Pot, exclude_pk=instance.pk)
        update_fields.append("slug")

    was_published = instance.is_published
    for attr, value in data.items():
        setattr(instance, attr, value)
        update_fields.append(attr)

    if not was_published and instance.is_published and not instance.first_published_at:
        instance.first_published_at = timezone.now()
        update_fields.append("first_published_at")

    if update_fields:
        instance.save(update_fields=list(set(update_fields)))

    return instance


@transaction.atomic
def delete_pot(instance: Pot) -> None:
    instance.delete()
