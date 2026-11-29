from shop.models import ContactMessage


def update_message(instance: ContactMessage, is_handled: bool) -> ContactMessage:
    instance.is_handled = is_handled
    instance.save(update_fields=["is_handled"])
    return instance
