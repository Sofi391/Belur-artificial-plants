import io
import uuid
import logging
from datetime import timedelta
from django.conf import settings
from django.db import transaction, IntegrityError
from django.utils import timezone
from PIL import Image as PilImage
from catalog.models import Plant, Pot, PlantImage, PotImage
from core.services.r2 import get_r2_client, generate_upload_url, verify_object, delete_object, PRESIGN_EXPIRY
from dashboard.models import PendingImageUpload

logger = logging.getLogger(__name__)

ALLOWED_CONTENT_TYPES = {"image/webp", "image/jpeg", "image/png"}
MAX_SLOT = 2

_EXPECTED_PIL_FORMAT = {
    "image/webp": "WEBP",
    "image/jpeg": "JPEG",
    "image/png": "PNG",
}

_MODEL_MAP = {
    "plant": (Plant, PlantImage, "plant"),
    "pot": (Pot, PotImage, "pot"),
}


def _get_product(product_type: str, product_id: int):
    product_model, image_model, fk_field = _MODEL_MAP[product_type]
    try:
        product = product_model.objects.get(pk=product_id)
    except product_model.DoesNotExist:
        raise ValueError(f"{product_type.capitalize()} {product_id} not found")
    return product, image_model, fk_field


def _object_key(product_type: str, product_id: int, content_type: str) -> str:
    extensions = {"image/webp": "webp", "image/jpeg": "jpg", "image/png": "png"}
    ext = extensions[content_type]
    return f"{product_type}s/{product_type}-{product_id}/{uuid.uuid4()}.{ext}"


def _validate_image_content(object_key: str, content_type: str) -> None:
    client = get_r2_client()
    response = client.get_object(Bucket=settings.R2_BUCKET_NAME, Key=object_key)
    try:
        body = response["Body"].read()
    finally:
        response["Body"].close()

    try:
        img = PilImage.open(io.BytesIO(body))
        img.verify()
        detected_format = img.format
    except Exception as exc:
        raise ValueError("Uploaded file is not a valid image") from exc

    expected_format = _EXPECTED_PIL_FORMAT[content_type]
    if detected_format != expected_format:
        raise ValueError(
            f"Image format mismatch: declared {content_type} but file is {detected_format}"
        )


def generate_upload_authorization(product_type: str, product_id: int, slot: int, content_type: str) -> dict:
    if product_type not in _MODEL_MAP:
        raise ValueError("product_type must be 'plant' or 'pot'")
    if slot not in range(MAX_SLOT + 1):
        raise ValueError("slot must be 0, 1, or 2")
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise ValueError(f"Unsupported content type: {content_type}")

    product, image_model, fk_field = _get_product(product_type, product_id)
    existing_count = image_model.objects.filter(**{fk_field: product}).count()
    slot_taken = image_model.objects.filter(**{fk_field: product, "sort_order": slot}).exists()
    if not slot_taken and existing_count >= MAX_SLOT + 1:
        raise ValueError("Maximum of 3 images already uploaded")

    object_key = _object_key(product_type, product_id, content_type)
    upload_url = generate_upload_url(object_key, content_type)

    expires_at = timezone.now() + timedelta(seconds=PRESIGN_EXPIRY)
    PendingImageUpload.objects.create(
        object_key=object_key,
        product_type=product_type,
        product_id=product_id,
        sort_order=slot,
        content_type=content_type,
        expires_at=expires_at,
    )

    return {"upload_url": upload_url, "object_key": object_key, "expires_in": PRESIGN_EXPIRY}


def confirm_upload(product_type: str, product_id: int, slot: int, object_key: str, content_type: str) -> tuple:
    if product_type not in _MODEL_MAP:
        raise ValueError("product_type must be 'plant' or 'pot'")
    if slot not in range(MAX_SLOT + 1):
        raise ValueError("slot must be 0, 1, or 2")

    expected_prefix = f"{product_type}s/{product_type}-{product_id}/"
    if not object_key.startswith(expected_prefix):
        raise ValueError("object_key does not belong to this product")

    pending = PendingImageUpload.objects.filter(
        object_key=object_key,
        product_type=product_type,
        product_id=product_id,
        sort_order=slot,
        content_type=content_type,
    ).first()
    if not pending or pending.is_expired():
        raise ValueError("No valid pending upload found for this object key")

    product, image_model, fk_field = _get_product(product_type, product_id)
    verify_object(object_key, content_type)
    _validate_image_content(object_key, content_type)

    try:
        with transaction.atomic():
            locked_pending = PendingImageUpload.objects.select_for_update().filter(
                object_key=object_key,
                product_type=product_type,
                product_id=product_id,
                sort_order=slot,
                content_type=content_type,
            ).first()
            if not locked_pending:
                raise ValueError("Pending upload not found")
            if locked_pending.is_confirmed:
                raise ValueError("This upload has already been confirmed")
            if locked_pending.is_expired():
                raise ValueError("Pending upload has expired")

            # Lock the product row to prevent concurrent slot conflicts
            product_model = _MODEL_MAP[product_type][0]
            product_model.objects.select_for_update().get(pk=product_id)

            existing = image_model.objects.filter(**{fk_field: product, "sort_order": slot}).first()
            if existing:
                old_key = str(existing.image)
                existing.image = object_key
                existing.save(update_fields=["image", "updated_at"])
                locked_pending.is_confirmed = True
                locked_pending.save(update_fields=["is_confirmed"])
                result = {"id": existing.pk, "sort_order": existing.sort_order, "image": object_key}
                is_new = False
            else:
                img = image_model.objects.create(**{fk_field: product, "sort_order": slot, "image": object_key})
                locked_pending.is_confirmed = True
                locked_pending.save(update_fields=["is_confirmed"])
                result = {"id": img.pk, "sort_order": img.sort_order, "image": object_key}
                is_new = True
                old_key = None
    except IntegrityError:
        raise ValueError("Image slot conflict: another upload was confirmed simultaneously")

    if not is_new and old_key:
        try:
            delete_object(old_key)
        except Exception:
            logger.exception("Failed to delete old R2 object %s after replacement", old_key)

    return result, is_new


def delete_image(image_id: int, product_type: str) -> None:
    if product_type not in _MODEL_MAP:
        raise ValueError("product_type must be 'plant' or 'pot'")

    _, image_model, _ = _MODEL_MAP[product_type]
    try:
        img = image_model.objects.get(pk=image_id)
    except image_model.DoesNotExist:
        raise ValueError(f"Image {image_id} not found")

    object_key = str(img.image)

    with transaction.atomic():
        img.delete()

    try:
        delete_object(object_key)
    except Exception:
        logger.exception("Failed to delete R2 object %s after DB record removal", object_key)
