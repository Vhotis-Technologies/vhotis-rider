from django.contrib import admin
from django.urls import path, include

urlpatterns = [
    path('rider-admin/', admin.site.urls),
    path('api/v1/', include('main.urls')),
]
