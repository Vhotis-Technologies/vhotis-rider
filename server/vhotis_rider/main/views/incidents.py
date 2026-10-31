"""
Rider incident management endpoints.

Riders can:
- Manually file an incident against an order (or free-form, no order required)
- List their own incidents
- Retrieve a single incident detail
- Add evidence to an open incident

Auto-incidents (store_closed, item_unavailable) are created in orders.py
and also appear here for listing/detail.
"""
import logging

from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from main.models import Order, Rider, RiderIncident, RiderPerformanceSnapshot, RiderIncidentEvidence
from main.utils.order_lookup import get_order_by_identifier

logger = logging.getLogger(__name__)


def _build_incident_response(incident, include_snapshot=True):
    evidence = [
        {
            'id': str(e.id),
            'evidence_type': e.evidence_type,
            'file_url': e.file_url or None,
            'text_content': e.text_content or None,
            'latitude': float(e.latitude) if e.latitude else None,
            'longitude': float(e.longitude) if e.longitude else None,
            'captured_at': e.captured_at.isoformat(),
        }
        for e in incident.evidence.order_by('captured_at')
    ]

    snapshot = None
    if include_snapshot:
        try:
            s = incident.performance_snapshot
            snapshot = {
                'rating': float(s.rating),
                'total_deliveries': s.total_deliveries,
                'completion_rate': float(s.completion_rate),
                'on_time_rate': float(s.on_time_rate),
                'open_incidents_count': s.open_incidents_count,
                'incidents_last_30_days': s.incidents_last_30_days,
                'captured_at': s.captured_at.isoformat(),
            }
        except RiderPerformanceSnapshot.DoesNotExist:
            snapshot = None

    return {
        'id': incident.id,
        'incident_number': incident.incident_number,
        'incident_type': incident.incident_type,
        'subject': incident.subject,
        'description': incident.description,
        'status': incident.status,
        'priority': incident.priority,
        'source_action': incident.source_action,
        'order_id': incident.order_id,
        'main_app_order_id': incident.main_app_order_id or None,
        'store_id': incident.store_id or None,
        'order_item_ids': incident.order_item_ids,
        'latitude': float(incident.latitude) if incident.latitude else None,
        'longitude': float(incident.longitude) if incident.longitude else None,
        'resolution_notes': incident.resolution_notes or None,
        'support_case_id': incident.support_case_id or None,
        'evidence': evidence,
        'performance_snapshot': snapshot,
        'created_at': incident.created_at.isoformat(),
        'updated_at': incident.updated_at.isoformat(),
        'resolved_at': incident.resolved_at.isoformat() if incident.resolved_at else None,
    }


class RiderIncidentView(APIView):
    """Rider-facing incident endpoints."""

    permission_classes = [IsAuthenticated]

    action_handlers = {
        'create': 'create_incident',
        'list': 'list_incidents',
        'detail': 'get_incident',
        'add_evidence': 'add_evidence',
    }

    def _get_rider(self, request):
        try:
            return request.user.rider_profile
        except Rider.DoesNotExist:
            return None

    def get(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        return getattr(self, self.action_handlers[action])(request)

    def post(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        return getattr(self, self.action_handlers[action])(request)

    # ------------------------------------------------------------------
    def create_incident(self, request):
        """
        POST /api/v1/incidents/create/
        Body: {
            incident_type, subject, description?,
            order_id?,            # optional — link to an order
            store_id?,
            order_item_ids?,
            latitude?, longitude?,
            priority?
        }
        """
        rider = self._get_rider(request)
        if not rider:
            return Response({'error': 'Rider profile not found'}, status=status.HTTP_403_FORBIDDEN)

        incident_type = request.data.get('incident_type')
        subject = request.data.get('subject', '').strip()
        description = request.data.get('description', '').strip()
        order_id = request.data.get('order_id')
        store_id = request.data.get('store_id', '')
        order_item_ids = request.data.get('order_item_ids', [])
        latitude = request.data.get('latitude')
        longitude = request.data.get('longitude')
        priority = request.data.get('priority', 'normal')

        if not incident_type or not subject:
            return Response(
                {'error': 'incident_type and subject are required'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        order = None
        if order_id:
            try:
                order = get_order_by_identifier(order_id)
                if order.rider != rider:
                    return Response(
                        {'error': 'Order is not assigned to this rider'},
                        status=status.HTTP_403_FORBIDDEN,
                    )
            except Order.DoesNotExist:
                return Response({'error': 'Order not found'}, status=status.HTTP_404_NOT_FOUND)

        incident = RiderIncident.objects.create(
            order=order,
            rider=rider,
            incident_type=incident_type,
            subject=subject,
            description=description,
            store_id=str(store_id),
            order_item_ids=order_item_ids if isinstance(order_item_ids, list) else [],
            latitude=latitude,
            longitude=longitude,
            main_app_order_id=str(order.main_app_order_id) if order and order.main_app_order_id else '',
            source_action='manual',
            priority=priority,
        )

        RiderPerformanceSnapshot.capture(incident=incident, rider=rider)

        return Response(_build_incident_response(incident), status=status.HTTP_201_CREATED)

    # ------------------------------------------------------------------
    def list_incidents(self, request):
        """
        GET /api/v1/incidents/list/
        Query params: status, incident_type, order_id
        """
        rider = self._get_rider(request)
        if not rider:
            return Response({'error': 'Rider profile not found'}, status=status.HTTP_403_FORBIDDEN)

        qs = RiderIncident.objects.filter(rider=rider)

        status_filter = request.query_params.get('status')
        if status_filter:
            qs = qs.filter(status=status_filter)

        type_filter = request.query_params.get('incident_type')
        if type_filter:
            qs = qs.filter(incident_type=type_filter)

        order_id = request.query_params.get('order_id')
        if order_id:
            qs = qs.filter(order_id=order_id)

        data = [
            {
                'id': i.id,
                'incident_number': i.incident_number,
                'incident_type': i.incident_type,
                'subject': i.subject,
                'status': i.status,
                'priority': i.priority,
                'source_action': i.source_action,
                'order_id': i.order_id,
                'main_app_order_id': i.main_app_order_id or None,
                'created_at': i.created_at.isoformat(),
                'updated_at': i.updated_at.isoformat(),
            }
            for i in qs.order_by('-created_at')
        ]
        return Response(data, status=status.HTTP_200_OK)

    # ------------------------------------------------------------------
    def get_incident(self, request):
        """
        GET /api/v1/incidents/detail/?incident_number=RID-...
        """
        rider = self._get_rider(request)
        if not rider:
            return Response({'error': 'Rider profile not found'}, status=status.HTTP_403_FORBIDDEN)

        incident_number = request.query_params.get('incident_number')
        if not incident_number:
            return Response({'error': 'incident_number is required'}, status=status.HTTP_400_BAD_REQUEST)

        incident = get_object_or_404(RiderIncident, incident_number=incident_number, rider=rider)
        return Response(_build_incident_response(incident))

    # ------------------------------------------------------------------
    def add_evidence(self, request):
        """
        POST /api/v1/incidents/add_evidence/
        Body: { incident_number, evidence_type, file_url?, text_content?, latitude?, longitude? }
        """
        rider = self._get_rider(request)
        if not rider:
            return Response({'error': 'Rider profile not found'}, status=status.HTTP_403_FORBIDDEN)

        incident_number = request.data.get('incident_number')
        evidence_type = request.data.get('evidence_type', 'photo')
        file_url = request.data.get('file_url', '').strip()
        text_content = request.data.get('text_content', '').strip()
        latitude = request.data.get('latitude')
        longitude = request.data.get('longitude')

        if not incident_number:
            return Response({'error': 'incident_number is required'}, status=status.HTTP_400_BAD_REQUEST)

        if not file_url and not text_content:
            return Response(
                {'error': 'Provide at least file_url or text_content'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        incident = get_object_or_404(RiderIncident, incident_number=incident_number, rider=rider)

        if incident.status in ('resolved', 'closed'):
            return Response(
                {'error': 'Cannot add evidence to a resolved or closed incident'},
                status=status.HTTP_400_BAD_REQUEST,
            )

        evidence = RiderIncidentEvidence.objects.create(
            incident=incident,
            evidence_type=evidence_type,
            file_url=file_url,
            text_content=text_content,
            latitude=latitude,
            longitude=longitude,
        )

        incident.save(update_fields=['updated_at'])

        return Response({
            'id': str(evidence.id),
            'evidence_type': evidence.evidence_type,
            'file_url': evidence.file_url or None,
            'text_content': evidence.text_content or None,
            'captured_at': evidence.captured_at.isoformat(),
        }, status=status.HTTP_201_CREATED)
