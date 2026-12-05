from django.shortcuts import render
from django.http import JsonResponse, HttpResponse
from django.views import View
from rest_framework import viewsets
from rest_framework.views import APIView
from rest_framework.response import Response
from .serializers import UserSerializer, StatisticsSerializer
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from django.contrib.auth import login, authenticate
from django.contrib.auth.decorators import login_required
from .forms import UserRegistrationForm
from django.shortcuts import redirect

from AiDialog.models import User


def test(request):
    return JsonResponse({'response': 'success'})

def main(request):
    return render(request=request, template_name='base.html')

class Statistic(APIView):
  
    def get(self, request):
        print(f'User: {request.user}')
        serializer = StatisticsSerializer(request.user)
        return JsonResponse(serializer.data)

class UserViewSet(viewsets.ModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer

@login_required(login_url='login')
def statistics_page(request):
    user = request.user 
    serializer = StatisticsSerializer(
        user
    )
    return render(request, 'statistics.html', {'statistics': serializer.data })

def user_register(request):
    if request.method == 'POST':
        form = UserRegistrationForm(request.POST)
        if form.is_valid():
            form.save()
            return redirect('login')
        print(f'Ошибка регистрации: {form.errors}')
    else:
        form = UserRegistrationForm()
        print(f'Ошибка регистрации (запрос неудачный): {form.errors}')


    return render(request, 'register.html', {'form': form})

#User_001 - Mephi090301
def user_login(request):
    if request.method == "POST":
        form = AuthenticationForm(data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            return redirect('statistics_page')
        print(f'Ошибка аутентификации: {form.errors}')
    else:
        form = AuthenticationForm()
    return render(request, 'login.html', {'form': form})