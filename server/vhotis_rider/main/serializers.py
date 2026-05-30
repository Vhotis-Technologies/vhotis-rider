from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer
from rest_framework.exceptions import ValidationError
from django.contrib.auth import authenticate
from django.db import models
from django.utils import timezone
from .models import (
    User, Rider, Order, OrderItem, DeliverySession, Earnings, Transaction, 
    Rating, Notification, PickupLocation, DeliveryLocation,
    Device, Issue, EmergencyContact, RiderLocation, ProofOfDelivery,
)

class UserSerializer(serializers.ModelSerializer):
    """Serializer for User model (authentication and basic profile)"""
    
    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone', 'gender', 'dob',
            'address', 'city', 'postal_code', 'country', 'profile_photo',
            'is_active', 'date_joined', 'last_login'
        ]
        read_only_fields = ['id', 'date_joined', 'last_login']

class RiderSerializer(serializers.ModelSerializer):
    """Serializer for Rider model with nested User data"""
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = Rider
        fields = [
            'id', 'user', 'latitude', 'longitude', 'location_updated_at',
            'status', 'rating', 'total_ratings', 'total_deliveries', 
            'successful_deliveries', 'cancelled_deliveries', 'acceptance_rate',
            'completion_rate', 'on_time_rate', 'total_earnings', 
            'available_balance', 'lifetime_earnings', 'employee_id', 
            'hire_date', 'employment_status', 'max_delivery_distance',
            'preferred_work_zones', 'is_verified', 'is_approved', 'approval_date',
            'background_check_completed', 'background_check_date', 
            'admin_notes', 'updated_at'
        ]
        read_only_fields = ['id', 'rating', 'total_ratings', 'total_deliveries', 
                           'successful_deliveries', 'cancelled_deliveries',
                           'total_earnings', 'lifetime_earnings', 'updated_at']

class RiderDetailSerializer(serializers.ModelSerializer):
    """Serializer for detailed rider information including nested user data"""
    user = UserSerializer(read_only=True)
    
    class Meta:
        model = Rider
        fields = '__all__'
        read_only_fields = ['id', 'rating', 'total_ratings', 'total_deliveries', 
                           'successful_deliveries', 'cancelled_deliveries',
                           'total_earnings', 'lifetime_earnings', 'updated_at']

class UserRegistrationSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)
    password_confirm = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = [
            'email', 'first_name', 'last_name', 'phone', 'password', 'password_confirm'
        ]

    def validate(self, attrs):
        if attrs['password'] != attrs['password_confirm']:
            raise serializers.ValidationError("Passwords don't match")
        return attrs

    def create(self, validated_data):
        validated_data.pop('password_confirm')
        password = validated_data.pop('password')
        user = User.objects.create_user(**validated_data)
        user.set_password(password)
        user.save()
        return user

class UserLoginSerializer(serializers.Serializer):
    username = serializers.CharField()  # Can be email or phone
    password = serializers.CharField()

    def validate(self, attrs):
        username = attrs.get('username')
        password = attrs.get('password')

        if username and password:
            # Try to authenticate with email first, then phone
            user = authenticate(username=username, password=password)
            
            if not user:
                raise serializers.ValidationError('Invalid credentials')
            
            if not user.is_active:
                raise serializers.ValidationError('User account is disabled')
                
            attrs['user'] = user
            return attrs
        else:
            raise serializers.ValidationError('Must include username and password')

class PickupLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = PickupLocation
        fields = '__all__'

class DeliveryLocationSerializer(serializers.ModelSerializer):
    class Meta:
        model = DeliveryLocation
        fields = '__all__'

class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = '__all__'

class OrderSerializer(serializers.ModelSerializer):
    order_items = OrderItemSerializer(many=True, read_only=True, source='items')
    pickup_locations = PickupLocationSerializer(many=True, read_only=True)
    delivery_location = DeliveryLocationSerializer(read_only=True, source='delivery_locations.first')
    rider = RiderSerializer(read_only=True)

    class Meta:
        model = Order
        fields = '__all__'
        read_only_fields = ['id', 'created_at', 'updated_at']

class OrderCreateSerializer(serializers.ModelSerializer):
    pickup_locations = PickupLocationSerializer(many=True)
    delivery_location = DeliveryLocationSerializer()
    order_items = OrderItemSerializer(many=True)

    class Meta:
        model = Order
        fields = [
            'main_app_order_id', 'buyer_id', 'buyer_phone', 'buyer_name',
            'delivery_fee', 'distance', 'estimated_preparation_time', 'tip_amount',
            'is_priority', 'is_contactless', 'delivery_left_at_door', 'photo_required',
            'payment_status', 'pickup_locations', 'delivery_location', 'order_items'
        ]

    def create(self, validated_data):
        pickup_locations_data = validated_data.pop('pickup_locations')
        delivery_data = validated_data.pop('delivery_location')
        items_data = validated_data.pop('order_items')

        order = Order.objects.create(**validated_data)
        
        # Create multiple pickup locations
        for pickup_data in pickup_locations_data:
            PickupLocation.objects.create(order=order, **pickup_data)
        
        # Create delivery location
        DeliveryLocation.objects.create(order=order, **delivery_data)
        
        # Create order items (linked to first pickup location for now)
        first_pickup = order.pickup_locations.first()
        for item_data in items_data:
            OrderItem.objects.create(order=order, pickup_location=first_pickup, **item_data)
        
        return order

class DeliverySessionSerializer(serializers.ModelSerializer):
    rider = RiderSerializer(read_only=True)

    class Meta:
        model = DeliverySession
        fields = '__all__'
        read_only_fields = ['start_time']

class EarningsSerializer(serializers.ModelSerializer):
    order = OrderSerializer(read_only=True)

    class Meta:
        model = Earnings
        fields = '__all__'

class TransactionSerializer(serializers.ModelSerializer):
    rider = RiderSerializer(read_only=True)

    class Meta:
        model = Transaction
        fields = '__all__'


class RatingSerializer(serializers.ModelSerializer):
    order = OrderSerializer(read_only=True)
    rider = RiderSerializer(read_only=True)

    class Meta:
        model = Rating
        fields = '__all__'

class NotificationSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Notification
        fields = '__all__'

class DeviceSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Device
        fields = '__all__'
        read_only_fields = ['created_at', 'last_login']


class IssueSerializer(serializers.ModelSerializer):
    order = OrderSerializer(read_only=True)
    reported_by = UserSerializer(read_only=True)

    class Meta:
        model = Issue
        fields = '__all__'
        read_only_fields = ['created_at', 'resolved_at']

class EmergencyContactSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmergencyContact
        fields = '__all__'

        
class ProofOfDeliverySerializer(serializers.ModelSerializer):
    photo = serializers.ImageField(required=False)
    
    class Meta:
        model = ProofOfDelivery
        fields = ['verification_method', 'photo', 'delivery_code', 
                  'notes', 'latitude', 'longitude']
        
    def validate(self, attrs):
        # Ensure photo is provided for photo verification method
        if attrs.get('verification_method') == 'photo' and not attrs.get('photo'):
            raise serializers.ValidationError("Photo is required for photo verification")
        return attrs


# Dashboard and Analytics Serializers
class UserStatsSerializer(serializers.ModelSerializer):
    total_orders = serializers.SerializerMethodField()
    total_earnings_today = serializers.SerializerMethodField()
    active_session = serializers.SerializerMethodField()
    rider_profile = RiderSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'rider_profile',
            'total_orders', 'total_earnings_today', 'active_session'
        ]

    def get_total_orders(self, obj):
        if hasattr(obj, 'rider_profile'):
            return obj.rider_profile.delivery_orders.count()
        return 0

    def get_total_earnings_today(self, obj):
        if hasattr(obj, 'rider_profile'):
            today = timezone.now().date()
            return obj.rider_profile.earnings.filter(created_at__date=today).aggregate(
                total=models.Sum('amount')
            )['total'] or 0
        return 0

    def get_active_session(self, obj):
        if hasattr(obj, 'rider_profile'):
            active_session = obj.rider_profile.delivery_sessions.filter(is_active=True).first()
            return DeliverySessionSerializer(active_session).data if active_session else None
        return None

# Simplified serializers for mobile app
class SimpleOrderSerializer(serializers.ModelSerializer):
    pickup_location = PickupLocationSerializer(read_only=True)
    delivery_location = DeliveryLocationSerializer(read_only=True)

    class Meta:
        model = Order
        fields = [
            'id', 'order_id', 'status', 'buyer_name', 'restaurant_name',
            'delivery_fee', 'distance', 'created_at', 'estimated_delivery_time',
            'pickup_location', 'delivery_location'
        ]

class SimpleUserSerializer(serializers.ModelSerializer):
    rider_profile = RiderSerializer(read_only=True)
    
    class Meta:
        model = User
        fields = [
            'id', 'email', 'first_name', 'last_name', 'phone', 'rider_profile'
        ]



class CustomTokenObtainPairSerializer(TokenObtainPairSerializer):
    def validate(self, attrs):
        print('Attrs', attrs)
        try:
            data = super().validate(attrs)
        except ValidationError as e:
            print(f"Validation Error: {e.detail}")
            raise e

        user = self.user
        
        # Add authentication status
        data['isAuthenticated'] = True
        
        # Get rider profile if it exists
        try:
            rider_profile = user.rider_profile
            active_order = rider_profile.get_active_delivery_order()
            data['user'] = {
                'id': str(user.id),
                'first_name': user.first_name,
                'phone': user.phone,
                'is_approved': rider_profile.is_approved,
                'is_verified': rider_profile.is_verified,
                'rider_status': rider_profile.status,
                'is_online': rider_profile.is_location_sharing_active(),
                'has_active_order': active_order is not None,
            }
        except AttributeError:
            # User doesn't have a rider profile yet
            data['user'] = {
                'id': str(user.id),
                'first_name': user.first_name,
                'phone': user.phone,
                'is_approved': False,
                'is_verified': False,
            }
        
        return data


