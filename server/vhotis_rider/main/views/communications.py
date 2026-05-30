from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from main.models import Notification
from main.serializers import NotificationSerializer


class NotificationsView(APIView):
    permission_classes = [IsAuthenticated]
    action_handlers = {
        'get_all_notifications': 'get_all_notifications',
        'mark_notification_read': 'mark_notification_read',
        'delete_notification': 'delete_notification',
    }

    def get(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def patch(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def delete(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def get_all_notifications(self, request):
        """
        Get all notifications for the authenticated user
        GET /api/v1/notifications/get_all_notifications/
        """
        try:
            notifications = Notification.objects.filter(user=request.user).order_by('-created_at')
            serializer = NotificationSerializer(notifications, many=True)
            
            # Format response to match frontend interface
            formatted_notifications = []
            for notification in serializer.data:
                formatted_notifications.append({
                    'id': str(notification['id']),
                    'title': notification['title'],
                    'date': notification['created_at'],  # ISO timestamp, frontend will format
                })
            
            return Response(formatted_notifications, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'Failed to fetch notifications', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def mark_notification_read(self, request):
        """
        Mark a notification as read
        PATCH /api/v1/notifications/mark_notification_read/
        Body: {'notification_id': <id>}
        """
        try:
            notification_id = request.data.get('notification_id')
            if not notification_id:
                return Response(
                    {'error': 'notification_id is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            notification = get_object_or_404(
                Notification,
                id=notification_id,
                user=request.user
            )
            
            notification.is_read = True
            notification.save()
            
            return Response({'success': True, 'message': 'Notification marked as read'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'Failed to mark notification as read', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
            

    def delete_notification(self, request):
        """
        Delete a notification
        DELETE /api/v1/notifications/delete_notification/
        Body: {'notification_id': <id>}
        """
        try:
            notification_id = request.data.get('notification_id')
            if not notification_id:
                return Response(
                    {'error': 'notification_id is required'},
                    status=status.HTTP_400_BAD_REQUEST
                )
            
            notification = get_object_or_404(
                Notification,
                id=notification_id,
                user=request.user
            )
            
            notification.delete()
            
            return Response({'success': True, 'message': 'Notification deleted'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'Failed to delete notification', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


class ChatsView(APIView):
    permission_classes = [IsAuthenticated]
    
    action_handlers = {
        'get_all_chats': 'get_all_chats',
    }

    def get(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def get_all_chats(self, request):
        """
        Get all chats for the authenticated user
        GET /api/v1/chats/get_all_chats/
        Returns empty array until Chat model is implemented
        """
        try:
            # Chat model doesn't exist yet, return empty array
            return Response([], status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'Failed to fetch chats', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
