from django.utils.text import slugify
from django.db.models import ProtectedError
from rest_framework.exceptions import ValidationError
from catalog.models import PlantType


def create_plant_type(name: str, sort_order: int = 0) -> PlantType:
    slug = slugify(name)
    if not slug:
        raise ValidationError({"name": "This name produces an empty slug. Use a valid name."})
    if PlantType.objects.filter(name__iexact=name).exists():
        raise ValidationError({"name": "A plant type with this name already exists."})
    if PlantType.objects.filter(slug=slug).exists():
        raise ValidationError({"name": "A plant type with this slug already exists."})
    return PlantType.objects.create(name=name, slug=slug, sort_order=sort_order)


def update_plant_type(instance: PlantType, name: str = None, sort_order: int = None) -> PlantType:
    changed = False
    if name is not None and name != instance.name:
        if PlantType.objects.filter(name__iexact=name).exclude(pk=instance.pk).exists():
            raise ValidationError({"name": "A plant type with this name already exists."})
        instance.name = name
        changed = True
    if sort_order is not None and sort_order != instance.sort_order:
        instance.sort_order = sort_order
        changed = True
    if changed:
        instance.save()
    return instance


def delete_plant_type(instance: PlantType) -> None:
    try:
        instance.delete()
    except ProtectedError:
        raise ValidationError(
            {"detail": "Cannot delete: plants are still assigned to this type."}
        )
