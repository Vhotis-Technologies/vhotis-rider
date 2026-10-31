from django.urls import path, include 
from main.views.onboarding import OnboardingView
from main.views.authentication import AuthenticationView, UpdatePushTokenView
from main.views.user_settings import SettingsView
from main.views.orders import OrderView
from main.views.location import UpdateLocationView
from main.views.availability import RiderAvailabilityView, AvailabilityLocationView
from main.views.earnings import EarningsView
from main.views.communications import ChatsView, NotificationsView
from main.views.incidents import RiderIncidentView
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('onboarding/', OnboardingView.as_view(), name='onboarding'),
    path('login/', AuthenticationView.as_view(), name='login'),
    path('refresh/', TokenRefreshView.as_view(), name='token-refresh'),
    path('update-push-token/', UpdatePushTokenView.as_view(), name='update-push-token'),
    path('settings/<action>/', SettingsView.as_view(), name='settings'),

    path('orders/<action>/', OrderView.as_view(), name='orders'),
    path('earnings/<action>/', EarningsView.as_view(), name='earnings'),
    path('chats/<action>/', ChatsView.as_view(), name='chats'),
    path('notifications/<action>/', NotificationsView.as_view(), name='notifications'),
    
    path('location/update/', UpdateLocationView.as_view(), name='location-update'),
    path('location/availability/', AvailabilityLocationView.as_view(), name='location-availability'),
    path('rider/availability/', RiderAvailabilityView.as_view(), name='rider-availability'),

    path('incidents/<str:action>/', RiderIncidentView.as_view(), name='rider_incidents'),
]