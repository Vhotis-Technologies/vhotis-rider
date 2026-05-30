from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from main.models import User, Rider, EmergencyContact
from django.utils import timezone
from rest_framework.permissions import AllowAny
from rest_framework_simplejwt.tokens import RefreshToken

class OnboardingView(APIView):
    permission_classes = [AllowAny]
    """
    Simplified onboarding for employee riders
    Bank accounts, vehicles, and identity verification handled by HR
    """
    def post(self, request):
        print(request.data)
        try:
            # Get the credentials from the request
            personal_info = request.data.get("personalInfo")

            # Create the user object using the personal_info
            user = User.objects.create_user(
                first_name=personal_info.get("first_name"),
                last_name=personal_info.get("last_name"),
                dob=personal_info.get("dob"),
                gender=personal_info.get("gender"),
                email=personal_info.get("email"),
                phone=personal_info.get("phoneNumber"),
                address=personal_info.get("address"),
                address_line_2=personal_info.get("address_line_2"),
                city=personal_info.get("city"),
                postal_code=personal_info.get("postal_code"),
                country=personal_info.get("country", "United Kingdom"),
                password=personal_info.get("password"),
            )
            user.save()

            # Create rider profile
            rider = Rider.objects.create(
                user=user,
                employee_id=personal_info.get("employee_id"),  # Assigned by HR
                hire_date=timezone.now(),
                employment_status="active",
                is_approved=False,  # Needs admin approval
            )
            
            # Update rider location if provided
            if personal_info.get("latitude") is not None and personal_info.get("longitude") is not None:
                rider.latitude = float(personal_info.get("latitude"))
                rider.longitude = float(personal_info.get("longitude"))
                rider.location_updated_at = timezone.now()
            
            rider.save()

            # Generate JWT tokens for auto-login
            refresh = RefreshToken.for_user(user)
            access_token = str(refresh.access_token)
            refresh_token = str(refresh)

            return Response({
                "success": True,
                "message": "Onboarding completed successfully",
                "user_id": user.id,
                "email": user.email,
                "tokens": {
                    "access": access_token,
                    "refresh": refresh_token
                },
                "user": {
                    "id": str(user.id),
                    "first_name": user.first_name,
                    "last_name": user.last_name,
                    "email": user.email,
                    "phone": user.phone,
                    "is_approved": rider.is_approved,
                    "is_verified": rider.is_verified,
                }
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({
                "success": False,
                "error": str(e)
            }, status=status.HTTP_400_BAD_REQUEST)

