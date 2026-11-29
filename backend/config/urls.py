
from django.contrib import admin
from django.urls import path, include
from tasks import views

urlpatterns = [
    path('admin/', admin.site.urls),

    # Homepage
    path('', views.home, name='home'),

    # API endpoints
    path('api/', include('tasks.urls')),
]
