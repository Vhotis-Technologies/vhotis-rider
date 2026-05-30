from django.contrib.auth.backends import ModelBackend
from django.contrib.auth import get_user_model
from django.db.models import Q

User = get_user_model()

class EmailOrPhoneBackend(ModelBackend):
    """
    Custom authentication backend that allows users to login with either email or phone.
    For superusers/admins, only email is allowed.
    """
    
    def authenticate(self, request, username=None, password=None, **kwargs):
        try:
            # For regular users, try both email and phone
            user = User.objects.get(
                Q(email=username) | Q(phone=username)
            )
            
            # For superusers/staff, only allow email login
            if user.is_superuser or user.is_staff:
                if username != user.email:
                    return None  # Superuser trying to login with phone - deny
            
            # Check password
            if user.check_password(password):
                return user
                
        except User.DoesNotExist:
            return None
        
        return None


