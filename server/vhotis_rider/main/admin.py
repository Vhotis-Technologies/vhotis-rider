"""
Django Admin Configuration for Rider Delivery App
Provides admin interface for managing riders, orders, and deliveries
"""

from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from django.utils.html import format_html
from django.utils import timezone
from django.db.models import Count, Sum, Avg
from .models import (
    User, Rider, Order, OrderItem, PickupLocation, DeliveryLocation,
    ProofOfDelivery, DeliverySession, Earnings, Transaction, Rating,
    Notification, Device, Issue, RiderLocation, EmergencyContact,
    RiderIncident, RiderPerformanceSnapshot, RiderIncidentEvidence,
)

# Admin site customization
admin.site.site_header = 'Vhotis Delivery Admin'
admin.site.site_title = 'Vhotis Delivery Admin'
admin.site.index_title = 'Delivery Management Dashboard'


# USER ADMIN

@admin.register(User)
class CustomUserAdmin(UserAdmin):
    """Admin for User model (authentication and basic profile)"""
    
    list_display = (
        'email', 'full_name_display', 'phone', 'is_active', 'date_joined'
    )
    list_filter = (
        'is_active', 'is_staff', 'is_superuser', 'date_joined'
    )
    search_fields = ('email', 'first_name', 'last_name', 'phone')
    ordering = ('-date_joined',)
    
    readonly_fields = (
        'date_joined', 'last_login', 'updated_at'
    )
    
    fieldsets = (
        ('Authentication', {
            'fields': ('email', 'password')
        }),
        ('Personal Information', {
            'fields': ('first_name', 'last_name', 'phone', 'gender', 'dob', 'profile_photo')
        }),
        ('Address', {
            'fields': ('address', 'address_line_2', 'city', 'postal_code', 'country'),
            'classes': ('collapse',)
        }),
        ('Status', {
            'fields': ('is_active',)
        }),
        ('Permissions', {
            'fields': ('is_staff', 'is_superuser', 'groups', 'user_permissions'),
            'classes': ('collapse',)
        }),
        ('Important Dates', {
            'fields': ('date_joined', 'last_login', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    add_fieldsets = (
        (None, {
            'classes': ('wide',),
            'fields': ('email', 'first_name', 'last_name', 'phone', 'password1', 'password2'),
        }),
    )
    
    def full_name_display(self, obj):
        return obj.full_name
    full_name_display.short_description = 'Name'


# RIDER ADMIN

class RiderInline(admin.StackedInline):
    model = Rider
    extra = 0
    readonly_fields = (
        'rating', 'total_ratings', 'total_deliveries', 'successful_deliveries', 
        'cancelled_deliveries', 'total_earnings', 'lifetime_earnings', 
        'location_updated_at', 'updated_at'
    )
    fieldsets = (
        ('Rider Status', {
            'fields': ('status', 'is_verified', 'is_approved', 'approval_date')
        }),
        ('Performance Metrics', {
            'fields': (
                'rating', 'total_ratings', 'total_deliveries', 
                'successful_deliveries', 'cancelled_deliveries',
                'acceptance_rate', 'completion_rate', 'on_time_rate'
            ),
            'classes': ('collapse',)
        }),
        ('Financial', {
            'fields': ('total_earnings', 'available_balance', 'lifetime_earnings'),
            'classes': ('collapse',)
        }),
        ('Employee Information', {
            'fields': ('employee_id', 'hire_date', 'employment_status')
        }),
        ('Location & Preferences', {
            'fields': ('latitude', 'longitude', 'location_updated_at', 'max_delivery_distance', 'preferred_work_zones'),
            'classes': ('collapse',)
        }),
        ('Background Check', {
            'fields': ('background_check_completed', 'background_check_date'),
            'classes': ('collapse',)
        }),
        ('Admin Notes', {
            'fields': ('admin_notes',),
            'classes': ('collapse',)
        }),
    )

@admin.register(Rider)
class RiderAdmin(admin.ModelAdmin):
    """Admin for Rider model (business logic)"""
    
    list_display = (
        'user_email', 'full_name_display', 'employee_id', 'status_badge', 
        'rating_display', 'total_deliveries', 'is_approved', 'hire_date'
    )
    list_filter = (
        'status', 'employment_status', 'is_approved', 'background_check_completed',
        'hire_date', 'user__date_joined'
    )
    search_fields = ('user__email', 'user__first_name', 'user__last_name', 'employee_id')
    ordering = ('-user__date_joined',)
    
    readonly_fields = (
        'rating', 'total_ratings', 'total_deliveries', 'successful_deliveries',
        'cancelled_deliveries', 'total_earnings', 'lifetime_earnings',
        'location_updated_at', 'updated_at'
    )
    
    fieldsets = (
        ('User Information', {
            'fields': ('user',)
        }),
        ('Rider Status', {
            'fields': ('status', 'is_verified', 'is_approved', 'approval_date')
        }),
        ('Performance Metrics', {
            'fields': (
                'rating', 'total_ratings', 'total_deliveries', 
                'successful_deliveries', 'cancelled_deliveries',
                'acceptance_rate', 'completion_rate', 'on_time_rate'
            ),
            'classes': ('collapse',)
        }),
        ('Financial', {
            'fields': ('total_earnings', 'available_balance', 'lifetime_earnings'),
            'classes': ('collapse',)
        }),
        ('Employee Information', {
            'fields': ('employee_id', 'hire_date', 'employment_status')
        }),
        ('Location & Preferences', {
            'fields': ('latitude', 'longitude', 'location_updated_at', 'max_delivery_distance', 'preferred_work_zones'),
            'classes': ('collapse',)
        }),
        ('Background Check', {
            'fields': ('background_check_completed', 'background_check_date'),
            'classes': ('collapse',)
        }),
        ('Admin Notes', {
            'fields': ('admin_notes',),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('updated_at',),
            'classes': ('collapse',)
        }),
    )
    
    def user_email(self, obj):
        return obj.user.email
    user_email.short_description = 'Email'
    
    def full_name_display(self, obj):
        return obj.user.full_name
    full_name_display.short_description = 'Name'
    
    def status_badge(self, obj):
        colors = {
            'online': 'green',
            'offline': 'gray',
            'delivering': 'blue',
            'on_break': 'orange',
            'unavailable': 'red',
        }
        color = colors.get(obj.status, 'gray')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 3px;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'
    
    def rating_display(self, obj):
        if obj.total_ratings > 0:
            stars = '⭐' * int(obj.rating)
            return format_html('{} ({:.2f})', stars, obj.rating)
        return '-'
    rating_display.short_description = 'Rating'


# Add RiderInline to UserAdmin
CustomUserAdmin.inlines = [RiderInline]


@admin.register(RiderLocation)
class RiderLocationAdmin(admin.ModelAdmin):
    """Admin for rider GPS location history"""
    
    list_display = (
        'rider', 'latitude', 'longitude', 'accuracy', 
        'speed', 'is_current', 'recorded_at'
    )
    list_filter = ('is_current', 'recorded_at')
    search_fields = ('rider__email', 'rider__first_name', 'rider__last_name')
    readonly_fields = ('recorded_at',)
    date_hierarchy = 'recorded_at'
    
    def has_add_permission(self, request):
        return False  # Locations are created by the app, not manually


@admin.register(EmergencyContact)
class EmergencyContactAdmin(admin.ModelAdmin):
    """Admin for rider emergency contacts"""
    
    list_display = ('user', 'name', 'relationship', 'phone', 'is_primary')
    list_filter = ('is_primary', 'relationship')
    search_fields = ('user__email', 'name', 'phone')


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('main_app_item_id',)


class PickupLocationInline(admin.StackedInline):
    model = PickupLocation
    extra = 0
    fields = (
        'store_id', 'store_name', 'phone', 'full_address',
        'latitude', 'longitude', 'landmark',
    )


class DeliveryLocationInline(admin.StackedInline):
    model = DeliveryLocation
    extra = 0
    fields = (
        'delivery_name', 'full_address', 'delivery_instructions',
        'latitude', 'longitude', 'landmark', 'floor_number', 'apartment_number',
    )


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    """Enhanced admin for delivery orders"""
    
    list_display = (
        'main_app_order_id', 'status_badge', 'rider', 'buyer_name', 
        'pickup_store_name', 'delivery_fee_display', 'is_late_badge', 'created_at'
    )
    list_filter = (
        'status', 'is_priority', 'is_contactless', 'delivered_to',
        'created_at', 'delivered_at'
    )
    search_fields = (
        'id', 'main_app_order_id', 'buyer_name', 'buyer_phone',
        'pickup_locations__store_name',
        'delivery_locations__delivery_name',
        'delivery_locations__full_address',
    )
    readonly_fields = (
        'id', 'main_app_order_id', 'created_at', 'updated_at',
        'assigned_at', 'accepted_at', 'rider_arrived_pickup_at',
        'picked_up_at', 'rider_arrived_delivery_at', 'delivered_at',
        'cancelled_at', 'is_late', 'rider_earning'
    )
    
    inlines = [OrderItemInline, PickupLocationInline, DeliveryLocationInline]
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Order Information', {
            'fields': (
                'id', 'main_app_order_id', 'status', 'rider',
                'is_priority', 'is_contactless', 'payment_status',
            ),
        }),
        ('Customer Details', {
            'fields': ('buyer_id', 'buyer_name', 'buyer_phone'),
        }),
        ('Delivery Options', {
            'fields': (
                'special_instructions', 'delivery_left_at_door', 'photo_required',
                'distance', 'estimated_duration', 'actual_duration',
            ),
        }),
        ('Code Verification', {
            'fields': (
                'code_verification_required', 'code_verification_pending',
                'code_verified_successfully', 'delivery_code_verified_at',
                'delivered_to', 'delivery_notes',
            ),
            'classes': ('collapse',),
        }),
        ('Financial', {
            'fields': (
                'delivery_fee', 'tip_amount', 'surge_multiplier',
                'total_order_value', 'rider_earning',
            ),
        }),
        ('Timing', {
            'fields': (
                'estimated_preparation_time', 'estimated_delivery_time',
                'assigned_at', 'accepted_at', 'rider_arrived_pickup_at',
                'picked_up_at', 'rider_arrived_delivery_at', 'delivered_at',
                'is_late',
            ),
            'classes': ('collapse',),
        }),
        ('Cancellation', {
            'fields': (
                'cancelled_at', 'cancelled_by', 'cancellation_reason', 'cancellation_notes',
            ),
            'classes': ('collapse',),
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )
    
    def status_badge(self, obj):
        colors = {
            'pending': 'gray',
            'searching_rider': 'orange',
            'rider_found': 'lightblue',
            'rider_accepted': 'blue',
            'rider_arrived_pickup': 'purple',
            'picked_up': 'darkblue',
            'in_transit': 'blue',
            'rider_arrived_delivery': 'lightgreen',
            'delivered': 'green',
            'cancelled': 'red',
            'failed': 'darkred',
        }
        color = colors.get(obj.status, 'gray')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 3px;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'
    
    def is_late_badge(self, obj):
        if obj.is_late:
            return format_html('<span style="color: red; font-weight: bold;">⚠️ LATE</span>')
        return '✓'
    is_late_badge.short_description = 'On Time'
    
    def delivery_fee_display(self, obj):
        return f"£{obj.delivery_fee}"
    delivery_fee_display.short_description = 'Delivery Fee'
    
    def pickup_store_name(self, obj):
        """Get store name from pickup location"""
        pickup = obj.pickup_location
        return pickup.store_name if pickup else '-'
    pickup_store_name.short_description = 'Store Name'


@admin.register(OrderItem)
class OrderItemAdmin(admin.ModelAdmin):
    """Admin for order items"""
    
    list_display = ('order', 'item_name', 'quantity', 'weight')
    list_filter = ('is_temperature_sensitive', 'requires_separate_bag')
    search_fields = ('item_name', 'order__main_app_order_id')
    readonly_fields = ('main_app_item_id',)


@admin.register(PickupLocation)
class PickupLocationAdmin(admin.ModelAdmin):
    """Admin for pickup locations"""
    
    list_display = ('order', 'store_name', 'full_address')
    search_fields = ('order__main_app_order_id', 'store_name', 'full_address')


@admin.register(DeliveryLocation)
class DeliveryLocationAdmin(admin.ModelAdmin):
    """Admin for delivery locations"""
    
    list_display = ('order', 'delivery_name', 'full_address', 'floor_number', 'apartment_number')
    search_fields = ('order__main_app_order_id', 'delivery_name', 'full_address')


@admin.register(ProofOfDelivery)
class ProofOfDeliveryAdmin(admin.ModelAdmin):
    """Admin for delivery proofs"""
    
    list_display = ('order', 'verification_method', 'has_photo', 'has_signature', 'created_at')
    list_filter = ('verification_method', 'created_at')
    search_fields = ('order__main_app_order_id', 'notes')
    readonly_fields = ('created_at', 'latitude', 'longitude')
    
    def has_photo(self, obj):
        return '✓' if obj.photo else '✗'
    has_photo.boolean = True
    
    def has_signature(self, obj):
        return '✓' if obj.signature else '✗'
    has_signature.boolean = True


@admin.register(DeliverySession)
class DeliverySessionAdmin(admin.ModelAdmin):
    """Admin for delivery sessions"""
    
    list_display = (
        'rider', 'start_time', 'end_time', 'duration_display',
        'total_deliveries', 'total_earnings_display', 'is_active'
    )
    list_filter = ('is_active', 'start_time')
    search_fields = ('rider__email', 'rider__first_name', 'rider__last_name')
    readonly_fields = ('start_time',)
    date_hierarchy = 'start_time'
    
    def duration_display(self, obj):
        if obj.end_time:
            duration = obj.end_time - obj.start_time
            hours = duration.total_seconds() / 3600
            return f"{hours:.1f} hrs"
        return "Active"
    duration_display.short_description = 'Duration'
    
    def total_earnings_display(self, obj):
        return f"£{obj.total_earnings}"
    total_earnings_display.short_description = 'Earnings'


@admin.register(Earnings)
class EarningsAdmin(admin.ModelAdmin):
    """Admin for earnings records"""
    
    list_display = (
        'rider', 'order', 'earning_type', 'amount_display',
        'payout_status', 'created_at'
    )
    list_filter = ('earning_type', 'payout_status', 'created_at')
    search_fields = (
        'rider__email', 'rider__first_name', 'rider__last_name',
        'order__main_app_order_id', 'description'
    )
    readonly_fields = ('created_at',)
    date_hierarchy = 'created_at'
    
    def amount_display(self, obj):
        return f"£{obj.amount}"
    amount_display.short_description = 'Amount'


@admin.register(Transaction)
class TransactionAdmin(admin.ModelAdmin):
    """Admin for financial transactions"""
    
    list_display = (
        'rider', 'transaction_type', 'amount_display',
        'status_badge', 'created_at'
    )
    list_filter = ('transaction_type', 'status', 'created_at')
    search_fields = (
        'rider__email', 'rider__first_name', 'rider__last_name',
        'reference_id', 'description'
    )
    readonly_fields = ('created_at', 'updated_at', 'completed_at')
    date_hierarchy = 'created_at'
    
    def amount_display(self, obj):
        return f"£{obj.amount}"
    amount_display.short_description = 'Amount'
    
    def status_badge(self, obj):
        colors = {
            'pending': 'orange',
            'processing': 'blue',
            'completed': 'green',
            'failed': 'red',
            'cancelled': 'gray',
        }
        color = colors.get(obj.status, 'gray')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 3px;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'


# ============================================================================
# RATINGS & FEEDBACK ADMIN
# ============================================================================

@admin.register(Rating)
class RatingAdmin(admin.ModelAdmin):
    """Admin for customer ratings"""
    
    list_display = ('rider', 'order', 'rating_stars', 'rated_by_name', 'created_at')
    list_filter = ('rating', 'created_at')
    search_fields = (
        'rider__email', 'order__main_app_order_id',
        'rated_by_name', 'comment'
    )
    readonly_fields = ('created_at', 'rated_by_id')
    date_hierarchy = 'created_at'
    
    def rating_stars(self, obj):
        return '⭐' * obj.rating
    rating_stars.short_description = 'Rating'


# ============================================================================
# NOTIFICATIONS & DEVICES ADMIN
# ============================================================================

@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    """Admin for push notifications"""
    
    list_display = (
        'user', 'title', 'notification_type',
        'is_read_badge', 'created_at'
    )
    list_filter = ('notification_type', 'is_read', 'created_at')
    search_fields = ('user__email', 'title', 'message')
    readonly_fields = ('created_at',)
    date_hierarchy = 'created_at'
    
    def is_read_badge(self, obj):
        if obj.is_read:
            return format_html('<span style="color: green;">✓ Read</span>')
        return format_html('<span style="color: red;">✗ Unread</span>')
    is_read_badge.short_description = 'Status'


@admin.register(Device)
class DeviceAdmin(admin.ModelAdmin):
    """Admin for device registrations"""
    
    list_display = (
        'user', 'device_type', 'device_model',
        'is_active', 'app_version', 'last_active'
    )
    list_filter = ('device_type', 'is_active', 'last_active')
    search_fields = ('user__email', 'device_id', 'device_model', 'device_token')
    readonly_fields = ('created_at', 'last_active')


# ============================================================================
# ISSUES & SUPPORT ADMIN
# ============================================================================

@admin.register(Issue)
class IssueAdmin(admin.ModelAdmin):
    """Admin for support issues"""
    
    list_display = (
        'id', 'reported_by', 'issue_type', 'priority_badge',
        'status_badge', 'created_at'
    )
    list_filter = ('issue_type', 'status', 'priority', 'created_at')
    search_fields = (
        'reported_by__email', 'subject', 'description',
        'order__main_app_order_id'
    )
    readonly_fields = ('created_at', 'updated_at', 'resolved_at')
    date_hierarchy = 'created_at'
    
    fieldsets = (
        ('Issue Details', {
            'fields': ('order', 'reported_by', 'issue_type', 'priority', 'status')
        }),
        ('Description', {
            'fields': ('subject', 'description')
        }),
        ('Resolution', {
            'fields': ('resolution_notes', 'resolved_at'),
            'classes': ('collapse',)
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',)
        }),
    )
    
    def priority_badge(self, obj):
        colors = {
            'low': 'lightgray',
            'normal': 'blue',
            'high': 'orange',
            'urgent': 'red',
        }
        color = colors.get(obj.priority, 'gray')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 3px;">{}</span>',
            color, obj.get_priority_display().upper()
        )
    priority_badge.short_description = 'Priority'
    
    def status_badge(self, obj):
        colors = {
            'open': 'red',
            'in_progress': 'blue',
            'resolved': 'green',
            'closed': 'gray',
        }
        color = colors.get(obj.status, 'gray')
        return format_html(
            '<span style="background-color: {}; color: white; padding: 3px 10px; border-radius: 3px;">{}</span>',
            color, obj.get_status_display()
        )
    status_badge.short_description = 'Status'


# ============================================================================
# RIDER INCIDENTS ADMIN
# ============================================================================

class RiderPerformanceSnapshotInline(admin.StackedInline):
    model = RiderPerformanceSnapshot
    extra = 0
    readonly_fields = (
        'rating', 'total_ratings', 'total_deliveries', 'successful_deliveries',
        'completion_rate', 'on_time_rate', 'employment_status', 'is_approved',
        'open_incidents_count', 'incidents_last_30_days', 'captured_at',
    )
    fields = (
        ('rating', 'total_ratings', 'total_deliveries', 'successful_deliveries'),
        ('completion_rate', 'on_time_rate'),
        ('employment_status', 'is_approved'),
        ('open_incidents_count', 'incidents_last_30_days'),
        'captured_at',
    )
    can_delete = False

    def has_add_permission(self, request, obj=None):
        return False


class RiderIncidentEvidenceInline(admin.TabularInline):
    model = RiderIncidentEvidence
    extra = 0
    readonly_fields = ('captured_at',)
    fields = ('evidence_type', 'file_url', 'text_content', 'latitude', 'longitude', 'captured_at')


@admin.register(RiderIncident)
class RiderIncidentAdmin(admin.ModelAdmin):
    list_display = (
        'incident_number', 'rider', 'incident_type', 'source_badge',
        'priority_badge', 'status_badge', 'created_at',
    )
    list_filter = ('incident_type', 'status', 'priority', 'source_action', 'created_at')
    search_fields = (
        'incident_number', 'rider__user__email', 'subject',
        'main_app_order_id', 'store_id',
    )
    readonly_fields = ('incident_number', 'created_at', 'updated_at', 'resolved_at')
    date_hierarchy = 'created_at'
    inlines = [RiderPerformanceSnapshotInline, RiderIncidentEvidenceInline]
    fieldsets = (
        ('Incident', {
            'fields': ('incident_number', 'rider', 'order', 'pickup_location', 'incident_type', 'source_action'),
        }),
        ('Details', {
            'fields': ('subject', 'description', 'priority', 'status'),
        }),
        ('Context', {
            'fields': ('store_id', 'order_item_ids', 'latitude', 'longitude', 'main_app_order_id'),
            'classes': ('collapse',),
        }),
        ('Resolution', {
            'fields': ('resolution_notes', 'action_taken', 'support_case_id', 'resolved_at'),
            'classes': ('collapse',),
        }),
        ('Timestamps', {
            'fields': ('created_at', 'updated_at'),
            'classes': ('collapse',),
        }),
    )

    def source_badge(self, obj):
        colors = {
            'report_store_closed': '#8B4513',
            'report_item_unavailable': '#FF8C00',
            'manual': '#4169E1',
        }
        label = {
            'report_store_closed': 'Auto: Store',
            'report_item_unavailable': 'Auto: Item',
            'manual': 'Manual',
        }
        color = colors.get(obj.source_action, 'gray')
        text = label.get(obj.source_action, obj.source_action)
        return format_html(
            '<span style="background:{};color:white;padding:2px 8px;border-radius:3px;font-size:11px">{}</span>',
            color, text,
        )
    source_badge.short_description = 'Source'

    def priority_badge(self, obj):
        colors = {'low': 'lightgray', 'normal': 'blue', 'high': 'orange', 'urgent': 'red'}
        color = colors.get(obj.priority, 'gray')
        return format_html(
            '<span style="background-color:{};color:white;padding:3px 10px;border-radius:3px">{}</span>',
            color, obj.get_priority_display().upper(),
        )
    priority_badge.short_description = 'Priority'

    def status_badge(self, obj):
        colors = {'open': 'red', 'under_review': 'darkorange', 'resolved': 'green', 'closed': 'gray'}
        color = colors.get(obj.status, 'gray')
        return format_html(
            '<span style="background-color:{};color:white;padding:3px 10px;border-radius:3px">{}</span>',
            color, obj.get_status_display(),
        )
    status_badge.short_description = 'Status'
