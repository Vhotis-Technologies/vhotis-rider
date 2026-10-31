from django.db import models, transaction
from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.utils.translation import gettext_lazy as _
from django.core.validators import MinValueValidator, MaxValueValidator
from django.utils import timezone
from django.db.models import Avg, Count, Q, Sum
from decimal import Decimal
import uuid


class CustomUserManager(BaseUserManager):
    """Custom manager for email-based authentication"""
    
    def create_user(self, email, password=None, **extra_fields):
        if not email:
            raise ValueError(_('The Email field must be set'))
        email = self.normalize_email(email)
        user = self.model(email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, email, password=None, **extra_fields):
        extra_fields.setdefault('is_staff', True)
        extra_fields.setdefault('is_superuser', True)
        extra_fields.setdefault('is_active', True)

        if extra_fields.get('is_staff') is not True:
            raise ValueError(_('Superuser must have is_staff=True.'))
        if extra_fields.get('is_superuser') is not True:
            raise ValueError(_('Superuser must have is_superuser=True.'))
        return self.create_user(email, password, **extra_fields)


class User(AbstractUser):
    """
    Base user model for authentication and basic profile information
    """
    
    username = None  # Remove username, use email instead
    email = models.EmailField(_('email address'), unique=True, db_index=True)
    phone = models.CharField(max_length=20, unique=True, db_index=True)
    is_active = models.BooleanField(default=True)
    date_joined = models.DateTimeField(auto_now_add=True)
    last_login = models.DateTimeField(auto_now=True)
    
    first_name = models.CharField(max_length=100)
    last_name = models.CharField(max_length=100)
    gender = models.CharField(max_length=20, blank=True, null=True, choices=[
        ('male', 'Male'),
        ('female', 'Female'),
        ('other', 'Other'),
        ('prefer_not_to_say', 'Prefer Not to Say'),
    ])
    dob = models.DateField(blank=True, null=True, help_text="Date of birth")
    profile_photo = models.ImageField(upload_to='profile_photos/', blank=True, null=True)
    address = models.TextField(blank=True, null=True)
    address_line_2 = models.CharField(max_length=255, blank=True, null=True)
    city = models.CharField(max_length=100, blank=True, null=True)
    postal_code = models.CharField(max_length=20, blank=True, null=True)
    country = models.CharField(max_length=100, default="United Kingdom")
    push_token = models.CharField(max_length=255, blank=True, null=True)
    allow_notifications = models.BooleanField(default=True)
    allow_email_notifications = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    objects = CustomUserManager()
    USERNAME_FIELD = 'email'
    REQUIRED_FIELDS = ['phone', 'first_name', 'last_name']
    
    class Meta:
        db_table = 'users'
        verbose_name = 'User'
        verbose_name_plural = 'Users'
        ordering = ['-date_joined']
        indexes = [
            models.Index(fields=['email', 'is_active']),
            models.Index(fields=['phone']),
        ]
    
    def __str__(self):
        return f"{self.get_full_name()} ({self.email})"
    
    @property
    def full_name(self):
        return f"{self.first_name} {self.last_name}".strip()


class RiderManager(models.Manager):
    """Custom manager for Rider model"""
    
    def online_riders(self):
        """Get all online and available riders"""
        return self.filter(
            status='online',
            user__is_active=True,
            is_verified=True,
            is_approved=True
        )
    
    def top_rated_riders(self, limit=10):
        """Get top rated riders"""
        return self.filter(
            user__is_active=True,
            total_deliveries__gte=10
        ).order_by('-rating', '-total_deliveries')[:limit]


class Rider(models.Model):
    """
    Rider profile model - Contains all rider-specific business logic
    OneToOne relationship with User for authentication
    """
    
    user = models.OneToOneField(User, on_delete=models.CASCADE, related_name='rider_profile')
    
    # Location tracking
    latitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True, db_index=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, blank=True, null=True, db_index=True)
    location_updated_at = models.DateTimeField(blank=True, null=True)
    
    # Rider status
    STATUS_CHOICES = [
        ("online", "Online"),
        ("offline", "Offline"),
        ("delivering", "Delivering"),
        ("on_break", "On Break"),
        ("unavailable", "Unavailable"),
    ]
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="offline", db_index=True)
    
    # Performance metrics
    rating = models.DecimalField(
        max_digits=3, 
        decimal_places=2,
        default=5.00,
        validators=[MinValueValidator(0), MaxValueValidator(5)]
    )
    total_ratings = models.IntegerField(default=0)
    total_deliveries = models.IntegerField(default=0, db_index=True)
    successful_deliveries = models.IntegerField(default=0)
    cancelled_deliveries = models.IntegerField(default=0)
    acceptance_rate = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        default=100.00,
        help_text="Percentage of accepted orders"
    )
    completion_rate = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        default=100.00,
        help_text="Percentage of completed deliveries"
    )
    on_time_rate = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        default=100.00,
        help_text="Percentage of on-time deliveries"
    )
    
    # Financial data
    total_earnings = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    available_balance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    lifetime_earnings = models.DecimalField(max_digits=12, decimal_places=2, default=0)
    
    # Employee information
    employee_id = models.CharField(max_length=50, unique=True, blank=True, null=True, db_index=True)
    hire_date = models.DateField(blank=True, null=True)
    employment_status = models.CharField(max_length=20, default="active", choices=[
        ('active', 'Active'),
        ('on_leave', 'On Leave'),
        ('suspended', 'Suspended'),
        ('terminated', 'Terminated'),
    ])
    
    # Work preferences
    max_delivery_distance = models.DecimalField(
        max_digits=5, 
        decimal_places=2, 
        default=10.00,
        help_text="Maximum delivery distance in km"
    )
    preferred_work_zones = models.JSONField(
        blank=True, 
        null=True,
        help_text="List of preferred postal codes/areas"
    )
    
    # Approval and verification
    is_verified = models.BooleanField(default=False, help_text="Email/phone verified")
    is_approved = models.BooleanField(default=False, db_index=True)
    approval_date = models.DateTimeField(null=True, blank=True)
    background_check_completed = models.BooleanField(default=False)
    background_check_date = models.DateField(null=True, blank=True)
    admin_notes = models.TextField(blank=True, null=True, help_text="Internal admin notes")
    
    updated_at = models.DateTimeField(auto_now=True)
    
    objects = RiderManager()
    
    class Meta:
        db_table = 'riders'
        verbose_name = 'Rider'
        verbose_name_plural = 'Riders'
        ordering = ['-user__date_joined']
        indexes = [
            models.Index(fields=['employee_id']),
            models.Index(fields=['status', 'is_approved']),
            models.Index(fields=['latitude', 'longitude']),
            models.Index(fields=['-rating', '-total_deliveries']),
        ]
    
    def __str__(self):
        return f"{self.user.full_name} (Rider)"
    
    
    def is_eligible_for_dispatch(self):
        """Whether the rider may go online and receive auto-assigned orders."""
        return (
            self.user.is_active
            and self.is_verified
            and self.is_approved
            and self.employment_status == 'active'
        )

    def is_available(self):
        """Check if rider is available for new deliveries"""
        return self.status == 'online' and self.is_eligible_for_dispatch()

    def get_active_delivery_order(self):
        """In-progress order assigned to this rider (if any)."""
        active_statuses = (
            'rider_found',
            'rider_accepted',
            'rider_arrived_pickup',
            'picked_up',
            'in_transit',
            'rider_arrived_delivery',
        )
        return (
            self.delivery_orders.filter(status__in=active_statuses)
            .order_by('-assigned_at', '-created_at')
            .first()
        )

    def has_active_delivery_order(self):
        return self.get_active_delivery_order() is not None

    def is_location_sharing_active(self):
        """Whether the rider should be treated as online for dispatch/heartbeat."""
        return self.status in ('online', 'delivering')
    
    def update_rating(self, new_rating):
        """Update rider's average rating"""
        if not (1 <= new_rating <= 5):
            raise ValueError("Rating must be between 1 and 5")
        
        total = (self.rating * self.total_ratings) + Decimal(str(new_rating))
        self.total_ratings += 1
        self.rating = total / self.total_ratings
        self.save(update_fields=['rating', 'total_ratings', 'updated_at'])
    
    def update_location(self, latitude, longitude):
        """Update rider's current location"""
        self.latitude = latitude
        self.longitude = longitude
        self.location_updated_at = timezone.now()
        self.save(update_fields=['latitude', 'longitude', 'location_updated_at'])
        
        # Also create location history entry
        RiderLocation.objects.create(
            rider=self,
            latitude=latitude,
            longitude=longitude,
            accuracy=0,  # Set from GPS data
        )
    
    def go_online(self):
        """Set rider status to online"""
        if not self.is_eligible_for_dispatch():
            raise ValueError("Rider is not eligible to go online")
        if self.status == 'delivering':
            raise ValueError("Cannot go online while on an active delivery")
        self.status = 'online'
        self.save(update_fields=['status', 'updated_at'])
    
    def go_offline(self):
        """Set rider status to offline"""
        if self.has_active_delivery_order():
            raise ValueError(
                'Cannot go offline while you have an active delivery'
            )
        self.status = 'offline'
        self.save(update_fields=['status', 'updated_at'])

    def sync_availability(self, latitude=None, longitude=None):
        """
        Align rider availability with active deliveries and optional GPS.
        Riders with an active order are forced online; coords refresh Redis.
        Returns True if Redis location was updated when coordinates were given.
        """
        if self.has_active_delivery_order() and self.status == 'offline':
            self.go_online()

        if latitude is None or longitude is None:
            return self.is_location_sharing_active()

        if not self.is_location_sharing_active():
            return False

        from main.services.location_service import LocationService

        location_service = LocationService()
        registered = location_service.register_rider_availability(
            str(self.id),
            float(latitude),
            float(longitude),
            name=self.user.full_name,
        )
        if registered:
            self.update_location(float(latitude), float(longitude))
        return registered
    
    def start_delivery(self):
        """Mark rider as currently delivering"""
        self.status = 'delivering'
        self.save(update_fields=['status', 'updated_at'])
    
    def complete_delivery(self, order):
        """Update stats after completing a delivery"""
        self.total_deliveries += 1
        self.successful_deliveries += 1
        self.total_earnings += order.rider_earning
        self.available_balance += order.rider_earning
        self.lifetime_earnings += order.rider_earning
        
        # Update rates
        self.completion_rate = (self.successful_deliveries / self.total_deliveries) * 100
        
        # Check if on time
        if order.delivered_at and order.estimated_delivery_time:
            if order.delivered_at <= order.estimated_delivery_time:
                on_time_count = Order.objects.filter(
                    rider=self,
                    status='delivered',
                    delivered_at__lte=models.F('estimated_delivery_time')
                ).count()
                self.on_time_rate = (on_time_count / self.total_deliveries) * 100
        
        self.status = 'online'  # Back to online after delivery
        self.save()


class RiderLocation(models.Model):
    """
    Real-time GPS tracking for riders
    Stores location history for tracking and analytics
    """
    rider = models.ForeignKey(Rider, on_delete=models.CASCADE, related_name='location_history')
    latitude = models.DecimalField(max_digits=9, decimal_places=6)
    longitude = models.DecimalField(max_digits=9, decimal_places=6)
    accuracy = models.FloatField(help_text="GPS accuracy in meters")
    altitude = models.FloatField(null=True, blank=True)
    speed = models.FloatField(null=True, blank=True, help_text="Speed in km/h")
    heading = models.FloatField(null=True, blank=True, help_text="Direction in degrees")
    battery_level = models.IntegerField(null=True, blank=True, help_text="Device battery percentage")
    is_current = models.BooleanField(default=True, db_index=True)
    recorded_at = models.DateTimeField(auto_now_add=True, db_index=True)
    
    class Meta:
        db_table = 'rider_locations'
        ordering = ['-recorded_at']
        indexes = [
            models.Index(fields=['rider', 'is_current']),
            models.Index(fields=['rider', '-recorded_at']),
            models.Index(fields=['latitude', 'longitude']),
        ]
    
    def __str__(self):
        return f"{self.rider.user.email} @ {self.recorded_at}"
    
    def save(self, *args, **kwargs):
        if self.is_current:
            # Set all other locations for this rider as not current
            RiderLocation.objects.filter(rider=self.rider, is_current=True).update(is_current=False)
        super().save(*args, **kwargs)


class EmergencyContact(models.Model):
    """Emergency contacts for riders (employees)"""
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='emergency_contacts')
    name = models.CharField(max_length=200)
    relationship = models.CharField(max_length=100)
    phone = models.CharField(max_length=20)
    phone_alternative = models.CharField(max_length=20, blank=True, null=True)
    email = models.EmailField(blank=True, null=True)
    is_primary = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    
    class Meta:
        db_table = 'emergency_contacts'
        verbose_name = 'Emergency Contact'
        verbose_name_plural = 'Emergency Contacts'
    
    def __str__(self):
        return f"{self.user.full_name} - {self.name} ({self.relationship})"


class Order(models.Model):
    """
    Delivery order received from main app via RabbitMQ
    """
    ORDER_STATUS = [
        ("pending", "Pending"),
        ("searching_rider", "Searching for Rider"),
        ("rider_found", "Rider Found"),
        ("rider_accepted", "Rider Accepted"),
        ("rider_arrived_pickup", "Rider Arrived at Pickup"),
        ("picked_up", "Order Picked Up"),
        ("in_transit", "In Transit"),
        ("rider_arrived_delivery", "Rider Arrived at Delivery"),
        ("delivered", "Delivered"),
        ("cancelled", "Cancelled"),
        ("failed", "Failed Delivery"),
    ]
    
    CANCELLATION_REASON = [
        ("customer_request", "Customer Request"),
        ("rider_unavailable", "Rider Unavailable"),
        ("restaurant_closed", "Restaurant Closed"),
        ("address_issue", "Address Issue"),
        ("weather", "Weather Conditions"),
        ("customer_not_available", "Customer Not Available"),
        ("order_incorrect", "Order Incorrect"),
        ("other", "Other"),
    ]
    
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    main_app_order_id = models.CharField(max_length=100, unique=True, db_index=True, help_text="Order ID from main app")
    rider = models.ForeignKey(Rider, on_delete=models.SET_NULL, null=True, blank=True, related_name='delivery_orders')
    
    buyer_id = models.IntegerField(db_index=True)
    buyer_name = models.CharField(max_length=200)
    buyer_phone = models.CharField(max_length=20)
    
    status = models.CharField(max_length=30, choices=ORDER_STATUS, default="pending", db_index=True)
    special_instructions = models.TextField(blank=True, null=True)
    is_priority = models.BooleanField(default=False, db_index=True)
    is_contactless = models.BooleanField(default=False)
    delivery_left_at_door = models.BooleanField(default=False, help_text="Can be left at door without code")
    photo_required = models.BooleanField(default=False, help_text="Photo proof required for delivery")
    payment_status = models.CharField(max_length=50, blank=True, null=True, help_text="Payment status from main app")
    
    # Delivery code verification tracking (verification handled by main app via RabbitMQ)
    code_verification_required = models.BooleanField(default=False, help_text="Whether delivery code verification is required")
    code_verified_successfully = models.BooleanField(default=False, help_text="Whether code was verified by main app")
    code_verification_pending = models.BooleanField(default=False, help_text="Whether verification request is pending")
    delivery_code_verified_at = models.DateTimeField(blank=True, null=True, help_text="Timestamp when code was verified")
    
    delivered_to = models.CharField(
        max_length=20,
        blank=True,
        null=True,
        choices=[
            ('customer', 'Customer (with code)'),
            ('left_at_door', 'Left at Door'),
            ('neighbor', 'Neighbor'),
            ('reception', 'Reception/Concierge'),
            ('other', 'Other'),
        ]
    )
    delivery_notes = models.TextField(blank=True, null=True)
    
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2)
    tip_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    surge_multiplier = models.DecimalField(max_digits=3, decimal_places=2, default=1.00)
    total_order_value = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    rider_earning = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    
    distance = models.DecimalField(max_digits=10, decimal_places=2, help_text="Distance in kilometers")
    estimated_preparation_time = models.IntegerField(default=0, help_text="Minutes")
    estimated_delivery_time = models.DateTimeField(null=True, blank=True)
    estimated_duration = models.IntegerField(default=0, help_text="Estimated delivery duration in minutes")
    actual_duration = models.IntegerField(null=True, blank=True, help_text="Actual delivery duration in minutes")
    
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    assigned_at = models.DateTimeField(null=True, blank=True)
    accepted_at = models.DateTimeField(null=True, blank=True)
    rider_arrived_pickup_at = models.DateTimeField(null=True, blank=True)
    picked_up_at = models.DateTimeField(null=True, blank=True)
    rider_arrived_delivery_at = models.DateTimeField(null=True, blank=True)
    delivered_at = models.DateTimeField(null=True, blank=True)
    cancelled_at = models.DateTimeField(null=True, blank=True)

    cancelled_by = models.CharField(max_length=20, blank=True, null=True, choices=[
        ('customer', 'Customer'),
        ('rider', 'Rider'),
        ('store', 'Store'),
        ('system', 'System'),
    ])
    cancellation_reason = models.CharField(max_length=30, choices=CANCELLATION_REASON, blank=True, null=True)
    cancellation_notes = models.TextField(blank=True, null=True)
    
    
    class Meta:
        db_table = 'orders'
        verbose_name = 'Order'
        verbose_name_plural = 'Orders'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['status', '-created_at']),
            models.Index(fields=['rider', 'status']),
            models.Index(fields=['main_app_order_id']),
            models.Index(fields=['-created_at', 'status']),
            models.Index(fields=['buyer_id']),
        ]
    
    def __str__(self):
        return f"Order {self.main_app_order_id} - {self.status}"
    
    @property
    def pickup_location(self):
        """Get pickup location"""
        return self.pickup_locations.first()
    
    @property
    def delivery_location(self):
        """Get delivery location"""
        return self.delivery_locations.first()
    
    @property
    def is_late(self):
        """Check if delivery is running late"""
        if self.estimated_delivery_time and self.status not in ['delivered', 'cancelled']:
            return timezone.now() > self.estimated_delivery_time
        return False
    
    def calculate_rider_earning(self):
        """Calculate how much rider earns from this order"""
        base_earning = self.delivery_fee * Decimal('0.75')
        surge_earning = base_earning * (self.surge_multiplier - 1)
        tip_earning = self.tip_amount
        self.rider_earning = base_earning + surge_earning + tip_earning
        return self.rider_earning
    
    def cleanup_location_data(self):
        """Remove pickup/delivery address records after the order is complete."""
        self.items.update(pickup_location=None)
        self.pickup_locations.all().delete()
        self.delivery_locations.all().delete()

    def change_status(self, new_status, changed_by=None, notes=None):
        """Change order status and update milestone timestamps."""
        self.status = new_status

        now = timezone.now()
        if new_status == 'rider_accepted':
            self.accepted_at = now
        elif new_status == 'rider_arrived_pickup':
            self.rider_arrived_pickup_at = now
        elif new_status == 'picked_up':
            self.picked_up_at = now
        elif new_status == 'rider_arrived_delivery':
            self.rider_arrived_delivery_at = now
        elif new_status == 'delivered':
            self.delivered_at = now
            if self.picked_up_at:
                duration = (now - self.picked_up_at).total_seconds() / 60
                self.actual_duration = int(duration)
        elif new_status == 'cancelled':
            self.cancelled_at = now

        # Clean up the location models after the order is either delivered or cancelled
        with transaction.atomic():
            self.save()
            if new_status == 'delivered' or new_status == 'cancelled':
                self.cleanup_location_data()


class OrderItem(models.Model):
    """Items in the delivery order"""
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="items")
    pickup_location = models.ForeignKey(
        'PickupLocation',
        on_delete=models.SET_NULL,
        related_name="items",
        null=True,
        blank=True,
        help_text="Which pickup location this item is from",
    )
    main_app_item_id = models.IntegerField(null=True, blank=True)
    item_name = models.CharField(max_length=255)
    quantity = models.IntegerField(default=1)
    weight = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True, help_text="Weight in kg")
    special_instructions = models.TextField(blank=True, null=True)
    is_temperature_sensitive = models.BooleanField(default=False)
    requires_separate_bag = models.BooleanField(default=False)
    
    class Meta:
        db_table = 'order_items'
        verbose_name = 'Order Item'
        verbose_name_plural = 'Order Items'
    
    def __str__(self):
        return f"{self.item_name} x{self.quantity} {self.weight}kg"


class PickupLocation(models.Model):
    """Pickup location for order (restaurant/store)"""
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="pickup_locations")
    store_id = models.IntegerField(db_index=True, null=True, blank=True, help_text="Store ID from main app")
    store_name = models.CharField(max_length=255)
    phone = models.CharField(max_length=20, blank=True, null=True)
    full_address = models.TextField(help_text="Complete address as single string")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    landmark = models.CharField(max_length=255, blank=True, null=True)
    
    class Meta:
        db_table = 'pickup_locations'
        verbose_name = 'Pickup Location'
        verbose_name_plural = 'Pickup Locations'
        indexes = [
            models.Index(fields=['order', 'store_id']),
            models.Index(fields=['latitude', 'longitude']),
        ]
    
    def __str__(self):
        return f"{self.store_name} - {self.full_address}"


class DeliveryLocation(models.Model):
    """Delivery location for order (customer address)"""
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name="delivery_locations")
    delivery_name = models.CharField(max_length=255, help_text="Recipient name")
    full_address = models.TextField(help_text="Complete delivery address as single string")
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    delivery_instructions = models.TextField(blank=True, null=True, help_text="Special delivery instructions")
    landmark = models.CharField(max_length=255, blank=True, null=True)
    floor_number = models.CharField(max_length=10, blank=True, null=True)
    apartment_number = models.CharField(max_length=20, blank=True, null=True)
    
    class Meta:
        db_table = 'delivery_locations'
        verbose_name = 'Delivery Location'
        verbose_name_plural = 'Delivery Locations'
        indexes = [
            models.Index(fields=['latitude', 'longitude']),
        ]
    
    def __str__(self):
        return f"{self.delivery_name} - {self.full_address}"


class ProofOfDelivery(models.Model):
    """
    Proof of delivery - photos, signatures, codes
    Critical for dispute resolution
    """
    VERIFICATION_METHOD = [
        ("photo", "Photo"),
        ("code", "Verification Code"),
    ]
    
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='proof_of_delivery')
    verification_method = models.CharField(max_length=20, choices=VERIFICATION_METHOD)
    photo = models.ImageField(upload_to='delivery_proofs/%Y/%m/%d/', blank=True, null=True)
    delivery_code = models.CharField(max_length=10, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'proof_of_delivery'
        verbose_name = 'Proof of Delivery'
        verbose_name_plural = 'Proofs of Delivery'
    
    def __str__(self):
        return f"Proof for {self.order.main_app_order_id} ({self.verification_method})"


# ============================================================================
# SESSIONS & EARNINGS
# ============================================================================

class DeliverySession(models.Model):
    """
    Delivery session tracking for riders
    Tracks when riders start/end their shift
    """
    rider = models.ForeignKey(Rider, on_delete=models.CASCADE, related_name='delivery_sessions')
    start_time = models.DateTimeField(auto_now_add=True)
    end_time = models.DateTimeField(null=True, blank=True)
    total_earnings = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    total_deliveries = models.IntegerField(default=0)
    total_distance = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    is_active = models.BooleanField(default=True, db_index=True)
    
    class Meta:
        db_table = 'delivery_sessions'
        verbose_name = 'Delivery Session'
        verbose_name_plural = 'Delivery Sessions'
        ordering = ['-start_time']
        indexes = [
            models.Index(fields=['rider', 'is_active']),
            models.Index(fields=['rider', '-start_time']),
        ]
    
    def __str__(self):
        return f"Session for {self.rider.user.full_name} on {self.start_time.date()}"
    
    def end_session(self):
        """End the active session"""
        self.end_time = timezone.now()
        self.is_active = False
        self.save()


class Earnings(models.Model):
    """
    Individual earning records for riders
    Linked to orders and sessions
    """
    EARNING_TYPE = [
        ("delivery_fee", "Delivery Fee"),
        ("tip", "Tip"),
        ("bonus", "Bonus"),
        ("incentive", "Incentive"),
        ("surge", "Surge Pricing"),
        ("adjustment", "Adjustment"),
    ]
    
    rider = models.ForeignKey(Rider, on_delete=models.CASCADE, related_name='earnings')
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name='earnings')
    session = models.ForeignKey(DeliverySession, on_delete=models.SET_NULL, null=True, blank=True, related_name='earnings')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    earning_type = models.CharField(max_length=20, choices=EARNING_TYPE)
    description = models.CharField(max_length=255, blank=True, null=True)
    payout_status = models.CharField(max_length=20, default='pending', choices=[
        ('pending', 'Pending'),
        ('paid', 'Paid'),
        ('held', 'Held'),
    ])
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    
    class Meta:
        db_table = 'earnings'
        verbose_name = 'Earning'
        verbose_name_plural = 'Earnings'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['rider', '-created_at']),
            models.Index(fields=['rider', 'payout_status']),
            models.Index(fields=['order']),
            models.Index(fields=['session']),
        ]
    
    def __str__(self):
        order_id = self.order.main_app_order_id if self.order else "N/A"
        return f"{self.rider.user.full_name} - £{self.amount} ({self.earning_type}) - Order: {order_id}"


class Transaction(models.Model):
    """
    Financial transactions for riders
    Payouts, adjustments, deductions
    """
    TRANSACTION_TYPE = [
        ("payout", "Payout"),
        ("adjustment", "Adjustment"),
        ("deduction", "Deduction"),
        ("refund", "Refund"),
        ("bonus", "Bonus"),
    ]
    
    TRANSACTION_STATUS = [
        ("pending", "Pending"),
        ("processing", "Processing"),
        ("completed", "Completed"),
        ("failed", "Failed"),
        ("cancelled", "Cancelled"),
    ]
    
    rider = models.ForeignKey(Rider, on_delete=models.CASCADE, related_name='transactions')
    amount = models.DecimalField(max_digits=10, decimal_places=2)
    transaction_type = models.CharField(max_length=20, choices=TRANSACTION_TYPE)
    status = models.CharField(max_length=20, choices=TRANSACTION_STATUS, default='pending', db_index=True)
    reference_id = models.CharField(max_length=100, blank=True, null=True, help_text="External transaction ID")
    description = models.TextField(blank=True, null=True)
    metadata = models.JSONField(blank=True, null=True, help_text="Additional transaction data")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    completed_at = models.DateTimeField(null=True, blank=True)
    
    class Meta:
        db_table = 'transactions'
        verbose_name = 'Transaction'
        verbose_name_plural = 'Transactions'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['rider', '-created_at']),
            models.Index(fields=['rider', 'status']),
            models.Index(fields=['reference_id']),
        ]
    
    def __str__(self):
        return f"{self.rider.user.full_name} - £{self.amount} ({self.transaction_type}) - {self.status}"


# ============================================================================
# RATINGS & FEEDBACK
# ============================================================================

class Rating(models.Model):
    """
    Ratings given to riders by customers
    """
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='ratings')
    rider = models.ForeignKey(Rider, on_delete=models.CASCADE, related_name='received_ratings')
    rating = models.IntegerField(validators=[MinValueValidator(1), MaxValueValidator(5)])
    comment = models.TextField(blank=True, null=True)
    rated_by_id = models.IntegerField(help_text="Customer ID from main app")
    rated_by_name = models.CharField(max_length=200)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    
    class Meta:
        db_table = 'ratings'
        verbose_name = 'Rating'
        verbose_name_plural = 'Ratings'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['rider', '-created_at']),
            models.Index(fields=['order']),
        ]
    
    def __str__(self):
        return f"Rating for {self.rider.user.full_name} - {self.rating}/5"
    
    def save(self, *args, **kwargs):
        is_new = self.pk is None
        super().save(*args, **kwargs)
        
        # Update rider's rating
        if is_new:
            self.rider.update_rating(self.rating)


# ============================================================================
# NOTIFICATIONS & DEVICES
# ============================================================================

class Notification(models.Model):
    """Push notifications for riders"""
    NOTIFICATION_TYPE = [
        ("new_order", "New Order"),
        ("order_update", "Order Update"),
        ("payment", "Payment"),
        ("system", "System"),
        ("promotion", "Promotion"),
        ("alert", "Alert"),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='notifications')
    title = models.CharField(max_length=255)
    message = models.TextField()
    notification_type = models.CharField(max_length=20, choices=NOTIFICATION_TYPE)
    is_read = models.BooleanField(default=False, db_index=True)
    data = models.JSONField(null=True, blank=True, help_text="Additional data like order_id, etc.")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    
    class Meta:
        db_table = 'notifications'
        verbose_name = 'Notification'
        verbose_name_plural = 'Notifications'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['user', 'is_read']),
            models.Index(fields=['user', '-created_at']),
        ]
    
    def __str__(self):
        return f"{self.user.email} - {self.title}"


class Device(models.Model):
    """
    Device registration for push notifications
    """
    DEVICE_TYPE_CHOICES = [
        ("android", "Android"),
        ("ios", "iOS"),
    ]
    
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="devices")
    device_id = models.CharField(max_length=255, unique=True)
    device_type = models.CharField(max_length=20, choices=DEVICE_TYPE_CHOICES)
    device_token = models.CharField(max_length=255, help_text="FCM/APNS token")  # FIXED: increased from 20
    device_model = models.CharField(max_length=100, blank=True, null=True)
    device_os = models.CharField(max_length=50, blank=True, null=True)
    device_name = models.CharField(max_length=100, blank=True, null=True)
    app_version = models.CharField(max_length=20, blank=True, null=True)
    is_active = models.BooleanField(default=True, db_index=True)
    last_active = models.DateTimeField(auto_now=True)
    created_at = models.DateTimeField(auto_now_add=True)
    
    class Meta:
        db_table = 'devices'
        verbose_name = 'Device'
        verbose_name_plural = 'Devices'
        indexes = [
            models.Index(fields=['user', 'is_active']),
            models.Index(fields=['device_id']),
        ]
    
    def __str__(self):
        return f"{self.user.email} - {self.device_type} - {self.device_model}"


# ============================================================================
# ISSUES & SUPPORT
# ============================================================================

class Issue(models.Model):
    """
    Issues and support tickets
    """
    ISSUE_STATUS = [
        ("open", "Open"),
        ("in_progress", "In Progress"),
        ("resolved", "Resolved"),
        ("closed", "Closed"),
    ]
    
    ISSUE_TYPE = [
        ("delivery_delay", "Delivery Delay"),
        ("wrong_item", "Wrong Item"),
        ("damaged_item", "Damaged Item"),
        ("customer_behavior", "Customer Behavior"),
        ("app_issue", "App Issue"),
        ("payment_issue", "Payment Issue"),
        ("safety_concern", "Safety Concern"),
        ("other", "Other"),
    ]
    
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='issues', null=True, blank=True)
    reported_by = models.ForeignKey(User, on_delete=models.CASCADE, related_name='reported_issues')
    issue_type = models.CharField(max_length=30, choices=ISSUE_TYPE)
    subject = models.CharField(max_length=255)
    description = models.TextField()
    status = models.CharField(max_length=20, choices=ISSUE_STATUS, default="open", db_index=True)
    priority = models.CharField(max_length=20, default="normal", choices=[
        ('low', 'Low'),
        ('normal', 'Normal'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ])
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)
    resolution_notes = models.TextField(blank=True, null=True)
    
    class Meta:
        db_table = 'issues'
        verbose_name = 'Issue'
        verbose_name_plural = 'Issues'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['reported_by', 'status']),
            models.Index(fields=['-created_at', 'status']),
            models.Index(fields=['order']),
        ]
    
    def __str__(self):
        return f"Issue #{self.id} - {self.issue_type} - {self.status}"


# ============================================================================
# RIDER INCIDENTS — durable order-linked reports filed by the rider
# ============================================================================

class RiderIncident(models.Model):
    """
    A structured incident report filed by a rider against a specific order.
    Covers operational events (store closed, item unavailable) as well as
    manually reported issues (safety, customer behaviour, payment disputes).

    Auto-created when a rider calls report_store_closed / report_item_unavailable.
    Can also be filed manually from the rider app.
    """

    INCIDENT_TYPE_CHOICES = [
        ('store_closed', 'Store Closed at Pickup'),
        ('item_unavailable', 'Item Unavailable at Store'),
        ('wrong_address', 'Wrong or Inaccessible Address'),
        ('customer_unavailable', 'Customer Unavailable at Delivery'),
        ('customer_behavior', 'Customer Behaviour Issue'),
        ('vehicle_issue', 'Vehicle / Equipment Issue'),
        ('safety_concern', 'Safety Concern'),
        ('delivery_blocked', 'Delivery Blocked or Refused'),
        ('payment_issue', 'Payment / Earnings Issue'),
        ('app_issue', 'App or Technical Issue'),
        ('other', 'Other'),
    ]

    STATUS_CHOICES = [
        ('open', 'Open'),
        ('under_review', 'Under Review'),
        ('resolved', 'Resolved'),
        ('closed', 'Closed'),
    ]

    PRIORITY_CHOICES = [
        ('low', 'Low'),
        ('normal', 'Normal'),
        ('high', 'High'),
        ('urgent', 'Urgent'),
    ]

    SOURCE_ACTION_CHOICES = [
        ('report_store_closed', 'Auto: Store Closed Report'),
        ('report_item_unavailable', 'Auto: Item Unavailable Report'),
        ('manual', 'Manually Filed by Rider'),
    ]

    incident_number = models.CharField(
        max_length=24,
        unique=True,
        db_index=True,
        blank=True,
        help_text='Auto-generated: RID-YYYYMMDD-NNNNN',
    )

    order = models.ForeignKey(
        Order,
        on_delete=models.CASCADE,
        related_name='incidents',
        null=True,
        blank=True,
    )
    rider = models.ForeignKey(
        Rider,
        on_delete=models.CASCADE,
        related_name='incidents',
    )

    incident_type = models.CharField(max_length=30, choices=INCIDENT_TYPE_CHOICES, db_index=True)
    subject = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')

    # Pickup/store context (for store_closed / item_unavailable)
    pickup_location = models.ForeignKey(
        'PickupLocation',
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='incidents',
    )
    store_id = models.CharField(max_length=100, blank=True, default='', db_index=True)
    order_item_ids = models.JSONField(
        default=list,
        blank=True,
        help_text='Item IDs from main app affected by this incident.',
    )

    # GPS at time of report
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default='normal', db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='open', db_index=True)

    resolution_notes = models.TextField(blank=True, default='')
    action_taken = models.CharField(
        max_length=50,
        blank=True,
        default='',
        help_text='warning | cleared | suspension | no_action',
    )

    # Cross-system references
    main_app_order_id = models.CharField(max_length=100, blank=True, default='', db_index=True)
    support_case_id = models.CharField(
        max_length=50,
        blank=True,
        default='',
        help_text='Reference once synced to the support management system.',
    )

    source_action = models.CharField(
        max_length=30,
        choices=SOURCE_ACTION_CHOICES,
        default='manual',
        help_text='How this incident was created.',
    )

    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = 'rider_incidents'
        verbose_name = 'Rider Incident'
        verbose_name_plural = 'Rider Incidents'
        ordering = ['-created_at']
        indexes = [
            models.Index(fields=['rider', 'status']),
            models.Index(fields=['rider', '-created_at']),
            models.Index(fields=['main_app_order_id']),
            models.Index(fields=['incident_type', 'status']),
        ]

    def __str__(self):
        return f"{self.incident_number} — {self.incident_type} ({self.status})"

    def save(self, *args, **kwargs):
        if not self.incident_number:
            from datetime import datetime
            prefix = datetime.now().strftime('%Y%m%d')
            last = (
                RiderIncident.objects.filter(incident_number__startswith=f'RID-{prefix}')
                .order_by('-incident_number')
                .first()
            )
            try:
                seq = int(last.incident_number.split('-')[-1]) + 1 if last else 1
            except (AttributeError, ValueError, IndexError):
                seq = 1
            self.incident_number = f'RID-{prefix}-{str(seq).zfill(5)}'
        super().save(*args, **kwargs)


class RiderPerformanceSnapshot(models.Model):
    """
    Snapshot of rider statistics captured at the moment an incident is filed.
    Gives support staff an accurate picture of rider state at that time,
    rather than relying on live stats that have since changed.
    """

    incident = models.OneToOneField(
        RiderIncident,
        on_delete=models.CASCADE,
        related_name='performance_snapshot',
    )
    rider = models.ForeignKey(
        Rider,
        on_delete=models.CASCADE,
        related_name='performance_snapshots',
    )

    # Frozen from Rider model at capture time
    rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    total_ratings = models.IntegerField(default=0)
    total_deliveries = models.IntegerField(default=0)
    successful_deliveries = models.IntegerField(default=0)
    completion_rate = models.DecimalField(max_digits=5, decimal_places=2, default=100)
    on_time_rate = models.DecimalField(max_digits=5, decimal_places=2, default=100)
    employment_status = models.CharField(max_length=20, default='active')
    is_approved = models.BooleanField(default=False)

    # Rolling incident history computed at capture time
    open_incidents_count = models.IntegerField(default=0)
    incidents_last_30_days = models.IntegerField(default=0)

    captured_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'rider_performance_snapshots'
        verbose_name = 'Rider Performance Snapshot'
        verbose_name_plural = 'Rider Performance Snapshots'

    def __str__(self):
        return f"Snapshot for {self.incident.incident_number}"

    @classmethod
    def capture(cls, incident, rider):
        """Create a snapshot from the rider's current live stats."""
        from django.utils import timezone
        thirty_days_ago = timezone.now() - timezone.timedelta(days=30)
        open_count = RiderIncident.objects.filter(
            rider=rider, status__in=('open', 'under_review')
        ).count()
        recent_count = RiderIncident.objects.filter(
            rider=rider, created_at__gte=thirty_days_ago
        ).count()
        return cls.objects.create(
            incident=incident,
            rider=rider,
            rating=rider.rating,
            total_ratings=rider.total_ratings,
            total_deliveries=rider.total_deliveries,
            successful_deliveries=rider.successful_deliveries,
            completion_rate=rider.completion_rate,
            on_time_rate=rider.on_time_rate,
            employment_status=rider.employment_status,
            is_approved=rider.is_approved,
            open_incidents_count=open_count,
            incidents_last_30_days=recent_count,
        )


class RiderIncidentEvidence(models.Model):
    """
    Photo or document evidence attached by the rider to an incident.
    e.g. photo of the closed store, photo of unavailable shelf, etc.
    """

    EVIDENCE_TYPE_CHOICES = [
        ('photo', 'Photo'),
        ('video', 'Video'),
        ('screenshot', 'App Screenshot'),
        ('statement', 'Written Statement'),
        ('other', 'Other'),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    incident = models.ForeignKey(
        RiderIncident,
        on_delete=models.CASCADE,
        related_name='evidence',
    )
    evidence_type = models.CharField(max_length=20, choices=EVIDENCE_TYPE_CHOICES, default='photo')
    file_url = models.URLField(max_length=500, blank=True, default='')
    text_content = models.TextField(blank=True, default='')
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    captured_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = 'rider_incident_evidence'
        verbose_name = 'Rider Incident Evidence'
        verbose_name_plural = 'Rider Incident Evidence'
        ordering = ['captured_at']

    def __str__(self):
        return f"{self.evidence_type} — {self.incident.incident_number}"