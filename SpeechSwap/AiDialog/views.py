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
    history = request.session.get('chat_history',[])
    llm_chat.update_history(new_history=history)

    print('\nMESSAGE\n')
    data = json.loads(request.body)
    message_from_client = data.get('message')
    print(f'data: {message_from_client}')

    llm_answer = llm_chat.get_response(message=message_from_client)

    history = llm_chat.messages
    # передавать не только ответ, но и всю историю

    print(f'Ответ от ИИ: {llm_answer}\n')

    request.session['chat_history'] = history

    return JsonResponse({
        'response':llm_answer
    })

# Подправить промпт для того, чтобы модель выдавала более широкие и честные советы по исправлению и не задавала новых вопросов при ошибке пользователя
# Подправить высоту экрана под мобильное устройство
# Ввести уведомления вместо точек о пройденых контрольных точках
# Заменить дизайн по шаблону, исправить поля для подсказок дял шаблонные от ИИ
