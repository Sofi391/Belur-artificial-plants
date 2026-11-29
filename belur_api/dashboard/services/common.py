from django.utils.text import slugify
from rest_framework.exceptions import ValidationError


def make_unique_slug(name: str, model, exclude_pk=None) -> str:
    slug = slugify(name)
    if not slug:
        raise ValidationError({"name": "This name produces an empty slug. Use a valid name."})
    candidate, n = slug, 1
    qs = model.objects.exclude(pk=exclude_pk) if exclude_pk else model.objects.all()
    while qs.filter(slug=candidate).exists():
        n += 1
        candidate = f"{slug}-{n}"
    return candidate
