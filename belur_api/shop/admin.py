from django.contrib import admin
from .models import ShopSettings, OpeningHours, ContactMessage


class OpeningHoursInline(admin.TabularInline):
    model = OpeningHours
    extra = 0
    can_delete = True


@admin.register(ShopSettings)
class ShopSettingsAdmin(admin.ModelAdmin):
    inlines = [OpeningHoursInline]
    
    def has_add_permission(self, request):
        # Only allow adding if no instance exists (singleton pattern)
        return not ShopSettings.objects.exists()
    
    def has_delete_permission(self, request, obj=None):
        # Prevent deletion of the singleton
        return False
    
    def get_queryset(self, request):
        qs = super().get_queryset(request)
        return qs.filter(pk=1)


@admin.register(ContactMessage)
class ContactMessageAdmin(admin.ModelAdmin):
    list_display = ['name', 'phone', 'created_at', 'is_handled']
    list_filter = ['is_handled', 'created_at']
    search_fields = ['name', 'phone', 'message']
    readonly_fields = ['created_at', 'updated_at']
    
    fieldsets = (
        ('Message', {
            'fields': ('name', 'phone', 'message')
        }),
        ('Status', {
            'fields': ('is_handled',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
