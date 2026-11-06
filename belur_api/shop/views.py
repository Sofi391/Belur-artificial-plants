from rest_framework import status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.throttling import AnonRateThrottle
from .models import ShopSettings, OpeningHours, ContactMessage
from .serializers import ShopSettingsSerializer, ContactMessageSerializer
from .utils import WEEKDAY_NAMES


class ContactFormThrottle(AnonRateThrottle):
    """Throttle contact form submissions to prevent spam."""
    rate = '3/hour'


@api_view(['GET'])
@permission_classes([AllowAny])
def shop_settings(request):
    """
    GET /api/shop/
    Returns shop information, location, contact details and opening hours.
    Returns 404 if the singleton ShopSettings has not been configured.
    """
    try:
        settings = ShopSettings.objects.prefetch_related('hours').get(pk=1)
    except ShopSettings.DoesNotExist:
        return Response(
            {"detail": "Shop settings have not been configured yet."},
            status=status.HTTP_404_NOT_FOUND
        )
    
    serializer = ShopSettingsSerializer(settings)
    
    # Ensure all 7 days are present in the response
    response_data = serializer.data
    existing_hours = {hour['weekday']: hour for hour in response_data['hours']}
    
    # Fill in missing days with closed status
    all_hours = []
    for weekday in range(7):
        if weekday in existing_hours:
            all_hours.append(existing_hours[weekday])
        else:
            all_hours.append({
                'weekday': weekday,
                'weekday_name': WEEKDAY_NAMES[weekday],
                'opens': None,
                'closes': None
            })
    
    response_data['hours'] = all_hours
    return Response(response_data)


@api_view(['POST'])
@permission_classes([AllowAny])
@throttle_classes([ContactFormThrottle])
def contact_submit(request):
    """
    POST /api/contact/
    Accepts contact form submissions with throttling to prevent spam.
    Returns 201 Created on success.
    """
    serializer = ContactMessageSerializer(data=request.data)
    
    if serializer.is_valid():
        serializer.save()
        return Response(
            {"detail": "Message sent successfully."},
            status=status.HTTP_201_CREATED
        )
    
    return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
