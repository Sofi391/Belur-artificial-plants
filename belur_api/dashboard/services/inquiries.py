from inquiries.models import Inquiry


def update_inquiry(instance: Inquiry, is_handled: bool) -> Inquiry:
    instance.is_handled = is_handled
    instance.save(update_fields=["is_handled"])
    return instance
