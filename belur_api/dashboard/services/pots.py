import logging

from django.utils import timezone
from django.db import transaction
from rest_framework.exceptions import ValidationError
from catalog.models import Pot
from core.services.r2 import delete_object
from .common import make_unique_slug

logger = logging.getLogger(__name__)


@transaction.atomic
def create_pot(data: dict) -> Pot:
    data = dict(data)
    # Never allow publishing on creation — images can't exist yet
    data["is_published"] = False

    pot = Pot.objects.create(**data, slug=make_unique_slug(data["name"], Pot))
    return pot


@transaction.atomic
def update_pot(instance: Pot, data: dict) -> Pot:
    data = dict(data)
    update_fields = []

    # Enforce: cannot publish without at least one image
    if data.get("is_published") and not instance.is_published:
        if not instance.images.exists():
            raise ValidationError({"is_published": "Upload at least one image before publishing."})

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
    image_keys = list(instance.images.values_list("image", flat=True))
    instance.delete()
    transaction.on_commit(lambda: _delete_r2_objects(image_keys))


def _delete_r2_objects(object_keys: list[str]) -> None:
    for key in object_keys:
        if not key:
            continue
        try:
            delete_object(str(key))
        except Exception:
            logger.exception("Failed to delete R2 object %s after product deletion", key)
