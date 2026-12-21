from datetime import timezone, datetime, timedelta
import json
import stat

from django.db import transaction
from django.db.models.aggregates import Max
from django.http import HttpResponse, JsonResponse
from django.shortcuts import get_object_or_404, redirect, render
from .services import LLMChat
from .models import TaskFromServer, UserAnswer, UserMistake, Theme, Mistake, PracticeSession
from django.contrib.auth.forms import AuthenticationForm
from django.contrib.auth import login, authenticate, logout
from .forms import UserRegistrationForm
from django.contrib.auth.decorators import login_required
from .prompts import SYSTEM_PROMPT_GENERATION, SYSTEM_PROMPT_CHECK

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

# @login_required
def chat(request):
    return render(request, 'AiDialog/chat.html')

def add_task_set(request):
    active_session = PracticeSession.objects.filter(user=request.user, is_active=True).first()
    if not active_session:
        return JsonResponse({'task_set': [], 'error': 'Нет активной сессии'}, status=400)

    llm_task_set = get_llm_answer(message=SYSTEM_PROMPT_GENERATION, role='system')
    if llm_task_set is None:
        return JsonResponse({'task_set': [], 'error': 'Не удалось сгенерировать задания'}, status=500)

    task_set = llm_task_set.get("tasks")

    tasks_in_session = TaskFromServer.objects.filter(practice_session=active_session)

    if tasks_in_session.exists():
        last_position = tasks_in_session.aggregate(m = Max('position'))['m']
        start_position = (last_position if last_position is not None else -1) + 1
    else:
        start_position = 0

    with transaction.atomic():
        created_tasks = save_task_from_server(
            task_set=task_set,
            user=request.user,
            session=active_session,
            theme_id=llm_task_set.get("theme_id"),
            start_position=start_position
        )
    return JsonResponse({
        'task_set': list(
            TaskFromServer.objects.filter(pk__in=created_tasks)
            .order_by('position')
            .values('id', 'message_text', 'position')
        )
    })


def load_task_set(request):
    try:
        data = json.loads(request.body) if request.body else {}
    except json.JSONDecodeError:
        data = {}
    new_session = bool(data.get('new_session'))

    if new_session:
        PracticeSession.objects.filter(user=request.user, is_active=True).update(is_active=False)

    active_session = PracticeSession.objects.filter(user=request.user, is_active=True).exists()
    if active_session:
        print(f'Пользователь {request.user.username} уже имеет активную сессию')
        task_set = TaskFromServer.objects.filter(user=request.user, practice_session__is_active=True).order_by('position')
        print(f'Загружено {task_set.count()} заданий для пользователя {request.user.username}: {[task.message_text for task in task_set]}')

        # Последние ответы пользователя по каждому заданию сессии
        latest_answers = {}
        for answer in UserAnswer.objects.filter(
            user=request.user,
            server_message__practice_session__is_active=True,
        ).order_by('id'):
            latest_answers[answer.server_message_id] = answer

        task_set_data = []
        for task in task_set:
            answer = latest_answers.get(task.id)
            task_set_data.append({
                'id': task.id,
                'message_text': task.message_text,
                'position': task.position,
                'user_text': answer.message_text if answer else None,
                'is_correct': answer.correct if answer else None,
                'feedback': answer.feedback if answer else None,
            })

        return JsonResponse({'task_set': task_set_data})

    else:
        print(f'Создание новой сессии для пользователя {request.user.username}')
        llm_task_set = get_llm_answer(message=SYSTEM_PROMPT_GENERATION, role='system')

        task_set = llm_task_set.get("tasks")
        with transaction.atomic():
            session = PracticeSession.objects.create(user=request.user, is_active=True)
            created_tasks = save_task_from_server(
                task_set=task_set,
                user=request.user,
                session=session,
                theme_id=llm_task_set.get("theme_id"),
            )
        return JsonResponse({
            'task_set': list(
                TaskFromServer.objects.filter(pk__in=created_tasks)
                .order_by('position')
                .values('id', 'message_text', 'position')
            )
        })

llm_chat = LLMChat()
# @login_required
def message(request):
    # history = request.session.get('chat_history',[])
    # llm_chat.update_history(new_history=history)

    print('\n------------------------------------\n')
    data = json.loads(request.body)
    message_from_client = data.get('message')
    print(f'Сообщение от клиента: {message_from_client}\nПолный набор данных: {data}\n')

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

        user_answer = save_user_answer(
            user=user,
            task_id=data.get('id'),
            message_text=data.get('message'),
            is_correct=llm_answer['is_correct'],
            feedback=llm_answer.get('feedback', ''),
        )


    except Exception as e:
        print(f'Ошибка при сохранении данных в базу: {e}')
        return JsonResponse({
            'response':llm_answer,
        })

    print(f'''
        Пользователь {user.username} ответил {user_answer.message_text} 
        на {user_answer.server_message.message_text} и получил оценку {user_answer.correct}\n
    ''')

    return JsonResponse({
        'is_correct': llm_answer['is_correct'],
        'feedback': llm_answer['feedback'],
        'status': 'success',
    })

def save_task_from_server(task_set, user, session, theme_id, start_position=0):
    theme = Theme.objects.get(id=theme_id)
    created_task_ids = []

    for position, task in enumerate(task_set):
        task_obj = TaskFromServer.objects.create(
            user=user,
            message_text=task.get("task_on_russian"),
            expected_response=task.get("answer_on_english"),
            practice_session=session,
            position=start_position + position,
        )
        task_obj.themes.add(theme)
        created_task_ids.append(task_obj.pk)

    return created_task_ids

def save_user_answer(user, task_id, message_text, is_correct, feedback=''):
    task = get_object_or_404(TaskFromServer, pk=task_id)
    current_time = timezone(timedelta(hours=5))
    current_time = datetime.now(current_time)
    user_answer = UserAnswer.objects.create(
        user = user,
        server_message = task,
        message_text = message_text,
        message_length = len(message_text.split(' ')),
        message_date = current_time.strftime("%Y-%m-%d %H:%M:%S"),
        correct = is_correct,
        feedback = feedback,
    )

    return user_answer

def get_llm_answer(message, role):
    llm_answer = None
    for i in range(3):
        print(f'Попытка генерации ответа номер {i}')
        llm_answer = llm_chat.get_response(message=message, role=role)
        if llm_answer == None:
            print(f'Неудачная попытка генерации ответа номер {i}')
        else:
            print(f'Ответ: {llm_answer}')
            return llm_answer

# Подправить промпт для того, чтобы модель выдавала более широкие и честные советы по исправлению и не задавала новых вопросов при ошибке пользователя
# Подправить высоту экрана под мобильное устройство
# Ввести уведомления вместо точек о пройденых контрольных точках
# Заменить дизайн по шаблону, исправить поля для подсказок дял шаблонные от ИИ
