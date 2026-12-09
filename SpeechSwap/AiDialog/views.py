import json
import stat

from django.http import HttpResponse, JsonResponse
from django.shortcuts import redirect, render
from .services import LLMChat
from .models import TaskFromServer, UserAnswer, UserMistake, Theme, Mistake
from django.contrib.auth.forms import AuthenticationForm
from django.contrib.auth import login, authenticate, logout
from .forms import UserRegistrationForm
from django.contrib.auth.decorators import login_required

def user_register(request):
    if request.method == 'POST':
        form = UserRegistrationForm(request.POST)
        if form.is_valid():
            form.save()
            return redirect('login')
    else:
        form = UserRegistrationForm()

    return render(request, 'AiDialog/register.html', {'form': form})

def user_login(request):
    if request.method == "POST":
        form = AuthenticationForm(data=request.POST)
        if form.is_valid():
            user = form.get_user()
            login(request, user)
            return redirect('chat')
        print(f'Ошибка аутентификации: {form.errors}')
    else:
        form = AuthenticationForm()
    return render(request, 'AiDialog/login.html', {'form': form})


def user_logout(request):
    logout(request)
    return redirect('login')

def home(request):
    pass

# @login_required
def chat(request):
    return render(request, 'AiDialog/chat.html')

llm_chat = LLMChat()
# @login_required
def message(request):
    # history = request.session.get('chat_history',[])
    # llm_chat.update_history(new_history=history)

    print('\n------------------------------------\n')
    data = json.loads(request.body)
    message_from_client = data.get('message')
    print(f'Сообщение от клиента: {message_from_client}')

    llm_answer = None
    for i in range(3):
        print(f'Попытка генерации ответа номер {i}')
        llm_answer = llm_chat.get_response(message=message_from_client)
        if llm_answer == None:
            print(f'Неудачная попытка генерации ответа номер {i}')
        else:
            break

    if llm_answer == None:
        return JsonResponse({
            'response': llm_answer,
            'status': 'failed'
        })

    # history = llm_chat.messages
    # # передавать не только ответ, но и всю историю

    # print(f'Ответ от ИИ: {llm_answer}\n')
    print(f'Ответ от сервера: {llm_answer}\n')

    try:
        user = request.user

        themes = Theme.objects.all()

        task = TaskFromServer.objects.create(
            user= user,
            message_text=llm_answer.get("task_on_russian"),
            expected_response=llm_answer.get("answer_on_english"),
        )

        task.themes.add(themes.get(id=llm_answer.get("theme_id")))

        user_answer = UserAnswer.objects.create(
            server_message=task,
            user=user,
            message_text=message_from_client,
            message_length=len(message_from_client.split(' ')),
            correct=llm_answer.get("is_correct"),
        )

        print(f'''Пользователь {user.username} ответил 
        {user_answer.message_text} на {user_answer.server_message.message_text} 
        (а должен был ответить ({user_answer.server_message.expected_response})) и получил оценку 
        {user_answer.correct}\n''')

    except Exception as e:
        print(f'Ошибка при сохранении данных в базу: {e}')
        return JsonResponse({
            'response':llm_answer,
        })

    return JsonResponse({
        'response':llm_answer,
        'status': 'success'
    })

# Подправить промпт для того, чтобы модель выдавала более широкие и честные советы по исправлению и не задавала новых вопросов при ошибке пользователя
# Подправить высоту экрана под мобильное устройство
# Ввести уведомления вместо точек о пройденых контрольных точках
# Заменить дизайн по шаблону, исправить поля для подсказок дял шаблонные от ИИ
