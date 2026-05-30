from rest_framework import viewsets, permissions
from rest_framework.authentication import SessionAuthentication, BasicAuthentication
from rest_framework_simplejwt.authentication import JWTAuthentication
from main.models import EmergencyContact
from main.serializers import EmergencyContactSerializer
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated


class SettingsView(APIView):
    permission_classes = [IsAuthenticated]

    action_handlers = {
        'get_emergency_contacts': 'get_emergency_contacts',
        'create_emergency_contact': 'create_emergency_contact',
        'update_emergency_contact': 'update_emergency_contact',
        'delete_emergency_contact': 'delete_emergency_contact',
        'follow_my_ride': 'follow_my_ride',
    }

    def get(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def post(self, request, *args, **kwargs):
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


    def get_emergency_contacts(self, request):
        try:
            emergency_contacts = EmergencyContact.objects.filter(user=request.user).order_by('-is_primary', '-created_at')
            serializer = EmergencyContactSerializer(emergency_contacts, many=True)
            return Response(serializer.data, status=status.HTTP_200_OK)
        except Exception:
            return Response({'error': 'Failed to fetch emergency contacts'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def create_emergency_contact(self, request):
        try:
            data = request.data.copy()
            data['user'] = request.user.id

            is_primary = data.get('is_primary') in [True, 'true', 'True', '1', 1]
            if is_primary:
                EmergencyContact.objects.filter(user=request.user, is_primary=True).update(is_primary=False)

            serializer = EmergencyContactSerializer(data=data)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response({'error': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'error': 'Failed to create emergency contact'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


    def update_emergency_contact(self, request):
        try:
            contact_id = request.data.get('id')
            if not contact_id:
                return Response({'error': 'Contact id is required'}, status=status.HTTP_400_BAD_REQUEST)

            try:
                contact = EmergencyContact.objects.get(id=contact_id, user=request.user)
            except EmergencyContact.DoesNotExist:
                return Response({'error': 'Contact not found'}, status=status.HTTP_404_NOT_FOUND)

            data = request.data.copy()
            data.pop('user', None)

            is_primary = data.get('is_primary') in [True, 'true', 'True', '1', 1]
            if is_primary:
                EmergencyContact.objects.filter(user=request.user, is_primary=True).exclude(id=contact.id).update(is_primary=False)

            serializer = EmergencyContactSerializer(contact, data=data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response({'error': serializer.errors}, status=status.HTTP_400_BAD_REQUEST)
        except Exception:
            return Response({'error': 'Failed to update emergency contact'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)


    def delete_emergency_contact(self, request):
        try:
            contact_id = request.query_params.get('id') or request.data.get('id')
            if not contact_id:
                return Response({'error': 'Contact id is required'}, status=status.HTTP_400_BAD_REQUEST)

            try:
                contact = EmergencyContact.objects.get(id=contact_id, user=request.user)
            except EmergencyContact.DoesNotExist:
                return Response({'error': 'Contact not found'}, status=status.HTTP_404_NOT_FOUND)

            contact.delete()
            return Response({'success': True}, status=status.HTTP_200_OK)
        except Exception:
            return Response({'error': 'Failed to delete emergency contact'}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    def follow_my_ride(self, request):
        return Response({'message': 'Not implemented'}, status=status.HTTP_200_OK)