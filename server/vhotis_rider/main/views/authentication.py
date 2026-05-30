from rest_framework_simplejwt.views import TokenObtainPairView
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from main.serializers import CustomTokenObtainPairSerializer


class AuthenticationView(TokenObtainPairView):
    serializer_class = CustomTokenObtainPairSerializer


class UpdatePushTokenView(APIView):
    """
    Handle push token updates for authenticated riders
    """
    permission_classes = [IsAuthenticated]
    
    def post(self, request):
        """
        Update rider's push notification token
        POST /api/v1/update-push-token/
        Body: { push_token: string }
        """
        try:
            push_token = request.data.get('push_token')
            
            if not push_token:
                return Response(
                    {'error': 'push_token is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            # Update user's push token
            user = request.user
            user.push_token = push_token
            user.save(update_fields=['push_token', 'updated_at'])
            
            return Response({
                'success': True,
                'message': 'Push token updated successfully',
                'push_token': push_token
            }, status=status.HTTP_200_OK)
            
        except Exception as e:
            return Response(
                {'error': f'Failed to update push token: {str(e)}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
