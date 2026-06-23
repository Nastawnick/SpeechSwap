from django.http import HttpResponse
from django.shortcuts import render

def home(request):
    return HttpResponse("""
        <h1>Добро пожаловать!</h1>
    """)

def chat(request):
    return render(request, 'AiDialog/chat.html')