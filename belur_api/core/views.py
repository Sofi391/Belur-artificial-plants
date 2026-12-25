import logging

from django.db import DatabaseError, connection
from django.http import JsonResponse
from django.views.decorators.http import require_safe

logger = logging.getLogger(__name__)


@require_safe
def health_check(request):
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
    except DatabaseError:
        logger.exception("Health check failed: database connectivity error")
        return JsonResponse(
            {
                "status": "unhealthy",
                "database": "disconnected",
                "detail": "Service is temporarily unavailable.",
                "code": "DATABASE_UNAVAILABLE",
            },
            status=503,
        )

    return JsonResponse({"status": "healthy", "database": "connected"})
