from decimal import Decimal

from django.db import IntegrityError, transaction

from catalog.models import Plant, Pot
from inquiries.models import Inquiry, InquiryItem


MAX_ITEMS = 20
VALID_KINDS = {"plant", "pot"}
VALID_CHANNELS = {"whatsapp", "telegram"}


class InquiryValidationError(Exception):
    """Raised when the submitted items fail validation."""
    def __init__(self, detail):
        self.detail = detail
        super().__init__(str(detail))


def _generate_reference():
    from django.utils import timezone
    year = timezone.now().year
    last = Inquiry.objects.filter(reference__startswith=f"BEL-{year}-").order_by("-id").first()
    if last:
        try:
            seq = int(last.reference.split("-")[-1]) + 1
        except (ValueError, IndexError):
            seq = 1
    else:
        seq = 1
    return f"BEL-{year}-{seq:06d}"


def create_inquiry(channel: str, raw_items: list) -> Inquiry:
    """
    Validate, resolve, and atomically create an Inquiry with its InquiryItems.
    Raises InquiryValidationError for any business rule violation.
    """
    # 1. Channel
    if channel not in VALID_CHANNELS:
        raise InquiryValidationError({"channel": "Must be 'whatsapp' or 'telegram'."})

    # 2. Item list basics
    if not raw_items:
        raise InquiryValidationError({"items": "At least one product is required."})
    if len(raw_items) > MAX_ITEMS:
        raise InquiryValidationError({"items": f"Maximum {MAX_ITEMS} products per inquiry."})

    # 3. Validate structure and check for duplicates
    seen = set()
    for entry in raw_items:
        kind = entry.get("kind")
        pid = entry.get("id")
        if kind not in VALID_KINDS:
            raise InquiryValidationError({"items": f"Invalid kind '{kind}'. Must be 'plant' or 'pot'."})
        if isinstance(pid, bool) or not isinstance(pid, int) or pid < 1:
            raise InquiryValidationError({"items": f"Invalid id '{pid}'."})
        key = (kind, pid)
        if key in seen:
            raise InquiryValidationError({"items": f"Duplicate product: {kind} id {pid}."})
        seen.add(key)

    # 4. Resolve products �?" collect unavailable ones to report all at once
    resolved = []
    unavailable = []

    plant_ids = [e["id"] for e in raw_items if e["kind"] == "plant"]
    pot_ids = [e["id"] for e in raw_items if e["kind"] == "pot"]

    plants = {p.id: p for p in Plant.objects.filter(id__in=plant_ids)} if plant_ids else {}
    pots = {p.id: p for p in Pot.objects.filter(id__in=pot_ids)} if pot_ids else {}

    for entry in raw_items:
        kind, pid = entry["kind"], entry["id"]
        obj = plants.get(pid) if kind == "plant" else pots.get(pid)

        if obj is None:
            unavailable.append({"kind": kind, "id": pid, "reason": "not_found"})
            continue
        if not obj.is_published:
            unavailable.append({"kind": kind, "id": pid, "reason": "not_published"})
            continue
        if not obj.in_stock:
            unavailable.append({"kind": kind, "id": pid, "reason": "out_of_stock"})
            continue

        resolved.append({"kind": kind, "obj": obj})

    if unavailable:
        raise InquiryValidationError({"unavailable_items": unavailable})

    # 5. Calculate total
    total = sum(Decimal(str(r["obj"].price)) for r in resolved)

    # 6. Atomically create Inquiry + InquiryItems (retry on reference collisions)
    for attempt in range(3):
        try:
            with transaction.atomic():
                inquiry = Inquiry.objects.create(
                    reference=_generate_reference(),
                    channel=channel,
                    total=total,
                    item_count=len(resolved),
                )
                for r in resolved:
                    obj = r["obj"]
                    InquiryItem.objects.create(
                        inquiry=inquiry,
                        kind=r["kind"],
                        plant=obj if r["kind"] == "plant" else None,
                        pot=obj if r["kind"] == "pot" else None,
                        name=obj.name,
                        slug=obj.slug,
                        unit_price=obj.price,
                        quantity=1,
                    )
                return inquiry
        except IntegrityError as e:
            diag = getattr(getattr(e, "__cause__", None), "diag", None)
            constraint_name = getattr(diag, "constraint_name", "") or ""
            is_reference_conflict = constraint_name == "inquiries_inquiry_reference_key"
            if not is_reference_conflict or attempt == 2:
                raise

    raise IntegrityError("Could not generate a unique inquiry reference.")
