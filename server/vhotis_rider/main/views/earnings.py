from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.utils import timezone
from django.db.models import Sum, Count, Q
from datetime import datetime, timedelta
from decimal import Decimal
from main.models import (
    Earnings, Order, DeliverySession, Rider
)
from collections import defaultdict


class EarningsView(APIView):
    permission_classes = [IsAuthenticated]
    
    action_handlers = {
        'weekly_summary': 'get_weekly_summary',
        'stats': 'get_stats',
        'balance': 'get_balance',
        'insights': 'get_insights',
    }

    def get(self, request, *args, **kwargs):
        action = kwargs.get('action')
        if action not in self.action_handlers:
            return Response({'error': 'Invalid action'}, status=status.HTTP_400_BAD_REQUEST)
        handler = getattr(self, self.action_handlers[action])
        return handler(request)

    def get_rider(self, request):
        """Helper to get rider profile"""
        try:
            return request.user.rider_profile
        except Rider.DoesNotExist:
            return None

    def calculate_week_dates(self, start_date_str, end_date_str):
        """Parse and validate date strings"""
        try:
            start_date = datetime.strptime(start_date_str, '%Y-%m-%d').date()
            end_date = datetime.strptime(end_date_str, '%Y-%m-%d').date()
            return start_date, end_date
        except ValueError:
            return None, None

    def get_weekly_summary(self, request):
        """
        Get weekly earnings summary with daily breakdown
        GET /api/v1/earnings/weekly_summary/?start_date=2024-06-02&end_date=2024-06-08
        """
        try:
            rider = self.get_rider(request)
            if not rider:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )

            start_date_str = request.GET.get('start_date')
            end_date_str = request.GET.get('end_date')

            if not start_date_str or not end_date_str:
                return Response(
                    {'error': 'start_date and end_date are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            start_date, end_date = self.calculate_week_dates(start_date_str, end_date_str)
            if not start_date or not end_date:
                return Response(
                    {'error': 'Invalid date format. Use YYYY-MM-DD'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Query Earnings model for the date range
            earnings = Earnings.objects.filter(
                rider=rider,
                created_at__date__gte=start_date,
                created_at__date__lte=end_date,
                payout_status__in=['pending', 'paid']
            )

            # Fallback to Order calculations if no Earnings exist
            if not earnings.exists():
                earnings_data = self._calculate_from_orders(rider, start_date, end_date)
            else:
                earnings_data = self._calculate_from_earnings_model(rider, earnings, start_date, end_date)

            return Response(earnings_data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'An error occurred while fetching weekly summary', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
        

    def _calculate_from_earnings_model(self, rider, earnings_queryset, start_date, end_date):
        """Calculate earnings from Earnings model"""
        # Group by earning type
        breakdown = defaultdict(float)
        daily_earnings = defaultdict(float)

        for earning in earnings_queryset:
            amount = float(earning.amount)
            breakdown[earning.earning_type] += amount
            
            # Group by date
            date_key = earning.created_at.date()
            if start_date <= date_key <= end_date:
                daily_earnings[str(date_key)] += amount

        # Map earning types to UI breakdown
        net_fare = breakdown.get('delivery_fee', 0)
        tips = breakdown.get('tip', 0)
        promotions = breakdown.get('bonus', 0) + breakdown.get('incentive', 0) + breakdown.get('surge', 0)
        total_earnings = net_fare + tips + promotions

        # Generate daily breakdown for all 7 days
        daily_breakdown = []
        current_date = start_date
        while current_date <= end_date:
            date_str = str(current_date)
            amount = daily_earnings.get(date_str, 0)
            daily_breakdown.append({
                'date': date_str,
                'amount': round(amount, 2),
                'isActive': amount > 0
            })
            current_date += timedelta(days=1)

        return {
            'startDate': start_date.strftime('%b %d'),
            'endDate': end_date.strftime('%b %d'),
            'totalAmount': round(total_earnings, 2),
            'dailyEarnings': daily_breakdown,
            'breakdown': {
                'netFare': round(net_fare, 2),
                'promotions': round(promotions, 2),
                'tips': round(tips, 2),
                'totalEarnings': round(total_earnings, 2),
            }
        }

    def _calculate_from_orders(self, rider, start_date, end_date):
        """Fallback: Calculate earnings from completed Order records"""
        orders = Order.objects.filter(
            rider=rider,
            status='delivered',
            delivered_at__date__gte=start_date,
            delivered_at__date__lte=end_date
        )

        daily_breakdown = defaultdict(float)
        net_fare = 0
        tips = 0

        for order in orders:
            # Get delivery fee and tip from order
            delivery_fee = float(order.delivery_fee) if order.delivery_fee else 0
            tip = float(order.tip_amount) if order.tip_amount else 0
            
            net_fare += delivery_fee
            tips += tip
            
            date_key = str(order.delivered_at.date())
            daily_breakdown[date_key] += delivery_fee + tip

        total_earnings = net_fare + tips

        # Generate daily breakdown for all 7 days
        daily_earnings = []
        current_date = start_date
        while current_date <= end_date:
            date_str = str(current_date)
            amount = daily_breakdown.get(date_str, 0)
            daily_earnings.append({
                'date': date_str,
                'amount': round(amount, 2),
                'isActive': amount > 0
            })
            current_date += timedelta(days=1)

        return {
            'startDate': start_date.strftime('%b %d'),
            'endDate': end_date.strftime('%b %d'),
            'totalAmount': round(total_earnings, 2),
            'dailyEarnings': daily_earnings,
            'breakdown': {
                'netFare': round(net_fare, 2),
                'promotions': 0,
                'tips': round(tips, 2),
                'totalEarnings': round(total_earnings, 2),
            }
        }

    def get_stats(self, request):
        """
        Get rider stats for a given period
        GET /api/v1/earnings/stats/?start_date=2024-06-02&end_date=2024-06-08
        """
        try:
            rider = self.get_rider(request)
            if not rider:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )

            start_date_str = request.GET.get('start_date')
            end_date_str = request.GET.get('end_date')

            if not start_date_str or not end_date_str:
                return Response(
                    {'error': 'start_date and end_date are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            start_date, end_date = self.calculate_week_dates(start_date_str, end_date_str)
            if not start_date or not end_date:
                return Response(
                    {'error': 'Invalid date format. Use YYYY-MM-DD'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Calculate online time from DeliverySession
            sessions = DeliverySession.objects.filter(
                rider=rider,
                start_time__date__gte=start_date,
                start_time__date__lte=end_date
            )

            total_seconds = 0
            for session in sessions:
                end_time = session.end_time if session.end_time else timezone.now()
                duration = end_time - session.start_time
                total_seconds += int(duration.total_seconds())

            hours = total_seconds // 3600
            minutes = (total_seconds % 3600) // 60
            online_time = f"{hours}h {minutes}m"

            # Count completed trips
            trips = Order.objects.filter(
                rider=rider,
                status='delivered',
                delivered_at__date__gte=start_date,
                delivered_at__date__lte=end_date
            ).count()

            return Response({
                'onlineTime': online_time,
                'trips': trips,
                'points': '---'
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'An error occurred while fetching stats', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def get_balance(self, request):
        """
        Get current balance and payout information
        GET /api/v1/earnings/balance/
        """
        try:
            rider = self.get_rider(request)
            if not rider:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )

            # Calculate pending balance
            pending_balance = Earnings.objects.filter(
                rider=rider,
                payout_status='pending'
            ).aggregate(total=Sum('amount'))['total'] or Decimal('0')

            # Get next payout date (you may need to adjust this based on your payout logic)
            next_payout_date = timezone.now().replace(day=1) + timedelta(days=32)
            next_payout_date = next_payout_date.replace(day=1)

            return Response({
                'balance': float(pending_balance),
                'nextPayoutDate': next_payout_date.strftime('%b %d'),
                'totalDeliveries': rider.total_deliveries
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'An error occurred while fetching balance', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )

    def get_insights(self, request):
        """
        Get detailed daily breakdown for a week
        GET /api/v1/earnings/insights/?start_date=2024-06-02&end_date=2024-06-08
        """
        try:
            rider = self.get_rider(request)
            if not rider:
                return Response(
                    {'error': 'Rider profile not found'},
                    status=status.HTTP_403_FORBIDDEN
                )

            start_date_str = request.GET.get('start_date')
            end_date_str = request.GET.get('end_date')

            if not start_date_str or not end_date_str:
                return Response(
                    {'error': 'start_date and end_date are required'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            start_date, end_date = self.calculate_week_dates(start_date_str, end_date_str)
            if not start_date or not end_date:
                return Response(
                    {'error': 'Invalid date format. Use YYYY-MM-DD'},
                    status=status.HTTP_400_BAD_REQUEST
                )

            # Get earnings grouped by day
            earnings = Earnings.objects.filter(
                rider=rider,
                created_at__date__gte=start_date,
                created_at__date__lte=end_date,
                payout_status__in=['pending', 'paid']
            ).order_by('created_at')

            # Group by date and earning type
            daily_insights = defaultdict(lambda: defaultdict(float))

            for earning in earnings:
                date_key = earning.created_at.date()
                if start_date <= date_key <= end_date:
                    date_str = date_key.strftime('%A')  # Full day name
                    daily_insights[date_str][earning.earning_type] += float(earning.amount)

            # Convert to required format with descriptions
            day_order = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
            insights = []

            current_date = start_date
            for day_name in day_order:
                if current_date > end_date:
                    break
                    
                actual_day_name = current_date.strftime('%A')
                if actual_day_name in daily_insights:
                    day_data = []
                    for earning_type, amount in daily_insights[actual_day_name].items():
                        # Map earning types to labels
                        label_map = {
                            'delivery_fee': 'Delivery Fees',
                            'tip': 'Tips',
                            'surge': 'Surge Pricing',
                            'bonus': 'Promotion Bonus',
                            'incentive': 'Incentive',
                        }
                        description_map = {
                            'delivery_fee': 'Base delivery earnings',
                            'tip': 'Customer tips',
                            'surge': 'Peak time bonus',
                            'bonus': 'Weekly promotion',
                            'incentive': 'Driver incentive',
                        }
                        
                        day_data.append({
                            'id': f"{actual_day_name}_{earning_type}_{current_date}",
                            'label': label_map.get(earning_type, 'Other'),
                            'amount': round(amount, 2),
                            'description': description_map.get(earning_type, '')
                        })
                    
                    if day_data:
                        insights.append({
                            'title': actual_day_name,
                            'data': sorted(day_data, key=lambda x: x['amount'], reverse=True)
                        })
                
                current_date += timedelta(days=1)

            return Response({
                'insights': insights,
                'totalAmount': sum(
                    sum(item['amount'] for item in day['data'])
                    for day in insights
                )
            }, status=status.HTTP_200_OK)
        except Exception as e:
            return Response(
                {'error': 'An error occurred while fetching insights', 'detail': str(e)},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )


