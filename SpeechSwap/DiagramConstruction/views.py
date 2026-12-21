from django.shortcuts import get_object_or_404, render
from django.http import JsonResponse, HttpResponse
from django.views import View
from rest_framework import viewsets
from rest_framework.exceptions import NotFound, PermissionDenied
from rest_framework.permissions import BasePermission, IsAuthenticated
from rest_framework.views import APIView
from rest_framework.response import Response
from .serializers import UserSerializer, StatisticsSerializer
from django.contrib.auth.forms import UserCreationForm, AuthenticationForm
from django.contrib.auth import login, authenticate
from django.contrib.auth.decorators import login_required
from .forms import UserRegistrationForm
from django.shortcuts import redirect

from django.contrib.auth import get_user_model
User = get_user_model()


def test(request):
    return JsonResponse({'response': 'success'})

def main(request):
    return render(request=request, template_name='base.html')

class Statistic(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        target_user = request.user
        requested_user_id = request.query_params.get('user_id')

        if requested_user_id is not None:
            if not request.user.is_superuser:
                raise PermissionDenied('Вы не можете просматривать статистику других пользователей.')
            if not requested_user_id.isdecimal():
                raise NotFound('Пользователь не найден.')
            target_user = get_object_or_404(User, pk=int(requested_user_id))

        serializer = StatisticsSerializer(target_user)
        return Response(serializer.data)


class IsSuperUser(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_superuser)


class UserViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = User.objects.all()
    serializer_class = UserSerializer
    permission_classes = [IsSuperUser]

@login_required(login_url='login')
def statistics_page(request):
    context = {}
    if request.user.is_superuser:
        context['available_users'] = User.objects.only('id', 'username').order_by('username')
    return render(request, 'statistics.html', context)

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

#User_001 - MEPHI090301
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