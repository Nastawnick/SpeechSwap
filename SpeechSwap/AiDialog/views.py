import json

from django.http import HttpResponse, JsonResponse
from django.shortcuts import render
from .services import LLMChat

def home(request):
    return HttpResponse("""
        <h1>Добро пожаловать!</h1>
    """)

def chat(request):
    return render(request, 'AiDialog/chat.html')

llm_chat = LLMChat()
def message(request):


    data = json.loads(request.body)
    message_from_client = data.get('message')
    # print(f'data: {message_from_client}')

    llm_answer = llm_chat.get_response(message=message_from_client)

    # print(f'Ответ от ИИ: {llm_answer}')

    return JsonResponse({
        'response':llm_answer
    })