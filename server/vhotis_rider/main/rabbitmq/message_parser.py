"""
Message parser and validator for incoming RabbitMQ messages from main app
"""
from typing import Any


import logging
from decimal import Decimal
from django.utils import timezone

logger = logging.getLogger(__name__)

class OrderMessageParser:
    """Parse and validate incoming order messages from main app"""
    
    @staticmethod
    def validate_message(message):
        """
        Validate that message has all required fields
        
        Args:
            message: Dictionary containing order message
            
        Returns:
            tuple: (is_valid: bool, error_message: str or None)
        """
        required_fields = [
            'message_type', 'main_app_order_id', 'buyer',
            'pickup_locations', 'delivery_address', 'financials',
            'delivery_details', 'metadata'
        ]
        
        for field in required_fields:
            if field not in message:
                return False, f"Missing required field: {field}"
        
        # Validate message type
        if message['message_type'] != 'new_order_pickup':
            return False, f"Invalid message type: {message['message_type']}"
        
        # Validate pickup_locations is not empty
        if not message.get('pickup_locations') or len(message['pickup_locations']) == 0:
            return False, "pickup_locations cannot be empty"
        
        # Validate each pickup location has required fields
        for i, location in enumerate[Any](message['pickup_locations']):
            required_location_fields = ['store_name', 'full_address', 'items']
            for field in required_location_fields:
                if field not in location:
                    return False, f"Pickup location {i} missing required field: {field}"
            
            # Validate items are not empty
            if not location.get('items') or len(location['items']) == 0:
                return False, f"Pickup location {i} has no items"
        
        # Validate delivery address
        delivery_addr = message.get('delivery_address', {})
        if not delivery_addr.get('full_address'):
            return False, "Delivery address missing full_address"
        
        # Validate financials
        financials = message.get('financials', {})
        if 'delivery_fee' not in financials:
            return False, "Financials missing delivery_fee"
        
        logger.info(f"Message validation passed for order {message['main_app_order_id']}")
        return True, None
    
    @staticmethod
    def parse_order_data(message):
        """
        Parse message and extract order data for model creation
        
        Args:
            message: Validated message dictionary
            
        Returns:
            dict: Parsed data ready for Order model creation
        """
        try:
            buyer = message['buyer']
            financials = message['financials']
            delivery_details = message['delivery_details']
            metadata = message['metadata']
            
            # Extract main order data
            order_data = {
                'main_app_order_id': message['main_app_order_id'],
                'buyer_id': 0,  # Rider app doesn't need buyer_id
                'buyer_name': buyer.get('name', ''),
                'buyer_phone': buyer.get('phone', ''),
                'status': 'pending',
                'is_contactless': message.get('delivery_address', {}).get('is_contactless', False),
                'delivery_left_at_door': delivery_details.get('delivery_left_at_door', False),
                'photo_required': delivery_details.get('photo_required', False),
                'payment_status': metadata.get('payment_status', ''),
                'delivery_fee': Decimal(str(financials.get('delivery_fee', 0))),
                'tip_amount': Decimal(str(financials.get('tip_amount', 0))),
                'distance': Decimal(str(delivery_details.get('distance_km', 0))),
                'code_verification_required': delivery_details.get('requires_delivery_code', False),
                'is_priority': delivery_details.get(
                    'is_priority',
                    metadata.get('is_priority', False),
                ),
            }
            
            return order_data
            
        except Exception as e:
            logger.error(f"Error parsing order data: {str(e)}")
            raise
    
    @staticmethod
    def parse_pickup_locations(message):
        """
        Parse pickup locations from message
        
        Args:
            message: Validated message dictionary
            
        Returns:
            list: List of pickup location data dictionaries
        """
        try:
            pickup_locations_data = []
            
            for location in message['pickup_locations']:
                pickup_data = {
                    'store_id': location.get('store_id'),  # May not be provided
                    'store_name': location['store_name'],
                    'phone': location.get('phone', ''),
                    'full_address': location['full_address'],
                    'latitude': Decimal(str(location['latitude'])) if location.get('latitude') else None,
                    'longitude': Decimal(str(location['longitude'])) if location.get('longitude') else None,
                    'landmark': location.get('landmark', ''),
                    'items': location['items']  # Keep items for later processing
                }
                pickup_locations_data.append(pickup_data)
            
            return pickup_locations_data
            
        except Exception as e:
            logger.error(f"Error parsing pickup locations: {str(e)}")
            raise
    
    @staticmethod
    def parse_delivery_location(message):
        """
        Parse delivery location from message
        
        Args:
            message: Validated message dictionary
            
        Returns:
            dict: Delivery location data dictionary
        """
        try:
            delivery = message['delivery_address']
            
            delivery_data = {
                'delivery_name': delivery.get('delivery_name', ''),
                'full_address': delivery['full_address'],
                'latitude': Decimal(str(delivery['latitude'])) if delivery.get('latitude') else None,
                'longitude': Decimal(str(delivery['longitude'])) if delivery.get('longitude') else None,
                'delivery_instructions': delivery.get('delivery_instructions', ''),
                'landmark': delivery.get('landmark', ''),
            }
            
            return delivery_data
            
        except Exception as e:
            logger.error(f"Error parsing delivery location: {str(e)}")
            raise
    
    @staticmethod
    def parse_order_items(pickup_location_data):
        """
        Parse order items from pickup location data
        
        Args:
            pickup_location_data: Dictionary containing pickup location with items
            
        Returns:
            list: List of order item data dictionaries
        """
        try:
            items_data = []
            
            for item in pickup_location_data.get('items', []):
                item_data = {
                    'item_name': item['product_name'],
                    'quantity': item['quantity'],
                    'weight': Decimal(str(item.get('weight', 0))) if item.get('weight') else None,
                    'special_instructions': item.get('special_instructions', ''),
                }
                items_data.append(item_data)
            
            return items_data
            
        except Exception as e:
            logger.error(f"Error parsing order items: {str(e)}")
            raise

