"""
Location tracking views for rider app
"""
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from main.services.location_service import LocationService
from main.models import Rider
import logging

logger = logging.getLogger(__name__)


class UpdateLocationView(APIView):
    """
    Handle rider location updates during active deliveries
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """
        Update rider location and trigger proximity notifications.

        POST /api/v1/location/update
        Body: latitude, longitude, order_id. accuracy and heading are accepted
        and ignored. ``order_id`` is only for the buyer proximity alert.
        The ops stream still receives a position with no order id.
        The logistics app does not call this today; the availability heartbeat does.
        """
        try:
            latitude = request.data.get('latitude')
            longitude = request.data.get('longitude')
            order_id = request.data.get('order_id')
            accuracy = request.data.get('accuracy')
            heading = request.data.get('heading')
            
            # Validate required fields
            if not all([latitude, longitude, order_id]):
                return Response(
                    {'error': 'latitude, longitude, and order_id are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Get rider profile
            try:
                rider = request.user.rider_profile
            except Rider.DoesNotExist:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )
            
            # Update location in shared Redis
            location_service = LocationService()
            success = location_service.update_rider_location(
                str(rider.id),
                order_id,
                float(latitude),
                float(longitude),
                name=rider.user.full_name,
            )
            
            if success:
                # Also update rider model location
                rider.update_location(float(latitude), float(longitude))
                
                return Response({
                    'success': True,
                    'message': 'Location updated successfully'
                }, status=status.HTTP_200_OK)
            else:
                return Response({
                    'success': False,
                    'message': 'Failed to update location in Redis'
                }, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
                
        except ValueError as e:
            return Response(
                {'error': f'Invalid coordinates: {str(e)}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        except Exception as e:
            logger.error(f"Error updating location: {str(e)}")
            return Response(
                {'error': f'Failed to update location: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

