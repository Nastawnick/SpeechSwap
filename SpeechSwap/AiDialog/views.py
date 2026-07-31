import json

from django.http import HttpResponse, JsonResponse
from django.shortcuts import render

def home(request):
    return HttpResponse("""
        <h1>Добро пожаловать!</h1>
    """)

def chat(request):
    return render(request, 'AiDialog/chat.html')

def message(request):
    data = json.loads(request.body)
    message = data.get('message')
    print(f'data: {message}')
    return JsonResponse({
        'success':'УСПЕХ'
    })