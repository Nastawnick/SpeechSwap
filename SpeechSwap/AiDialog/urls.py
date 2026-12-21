from django.urls import path
from . import views

urlpatterns = [
    path('chat/', views.chat, name='chat'),
    path('message/', views.message, name='message'),
    path('register/', views.user_register, name='register'),
    path('login/', views.user_login, name='login'),
    path('logout/', views.user_logout, name='logout'),
    path('load_task_set/', views.load_task_set, name='load_task_set'),
    path('add_task_set/', views.add_task_set, name='add_task_set'),
]