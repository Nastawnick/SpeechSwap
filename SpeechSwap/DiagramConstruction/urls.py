from django.urls import path, include
from . import views

from .views import UserViewSet
from rest_framework.routers import DefaultRouter 

router = DefaultRouter()
router.register(r'users', UserViewSet)


urlpatterns = [
    path('main', views.main, name='main'),
    path('api/statistics/', views.Statistic.as_view(), name='statistics'),
    path('statistics/', views.statistics_page, name='statistics_page'),
    path('', include(router.urls)),
    path('register/', views.user_register, name='register'),
    path('login/', views.user_login, name='login'),
]