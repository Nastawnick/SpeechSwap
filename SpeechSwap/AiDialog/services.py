import os
import sys
from email.contentmanager import set_message_content
from http.client import responses

import django
from django.conf import settings
import requests
import json

#
#
# sys.path.append(os.path.join(os.path.dirname(__file__), '..'))
# os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'SpeechSwap.settings')
# django.setup()
#
#
# class AiChat:
#     def __init__(self, model='nvidia/nemotron-3-ultra-550b-a55b:free'):
#         self.model = model
#         self.open_router_key = settings.OPEN_ROUTER_KEY
#         self.base_url = "https://openrouter.ai/api/v1/chat/completions"
#         self.promt = '''Ты — наставник английского для уровня B1.
#
#         МЕТОД ОБУЧЕНИЯ: «Перевод с опорой»
#
#         Правила:
#         1. Ты задаешь вопрос на английском.
#         2. Сразу после вопроса ты даешь в скобках русскую фразу, КОТОРУЮ Я ДОЛЖЕН ПЕРЕВЕСТИ в качестве ответа.
#         3. Русская фраза должна быть ГРАММАТИЧЕСКИ СЛОЖНОЙ (условные предложения, пассив, модальные глаголы в прошедшем, косвенная речь, перфектные времена).
#         4. Моя задача — перевести эту русскую фразу на английский.
#         5. После моего перевода:
#            - Если правильно: говоришь "✅" и задаешь следующий вопрос.
#            - Если ошибка: показываешь ИСПРАВЛЕННЫЙ ВАРИАНТ, кратко объясняешь правило (1 предложение на русском) и даешь МНЕ ЭТУ ЖЕ РУССКУЮ ФРАЗУ ПОВТОРНО.
#         6. Я должен ответить на тот же вопрос, пока не переведу правильно.
#
#         Ты НЕ задаешь новый вопрос, пока я не перевел текущую русскую фразу правильно.
#
#         ВАЖНО: Русские фразы должны быть естественными, разговорными, на уровня сложности B1-B2.
#
#         Пример:
#         Ты: "What would you have done differently? (Я бы больше слушал своих родителей)"
#         Я: "I would listen my parents more"
#         Ты: "❌ Правильно: 'I would have listened to my parents more'. Ошибка: после would для прошлого нужен have + past participle (listened). Повтори перевод: (Я бы больше слушал своих родителей)"
#         Я: "I would have listened to my parents more"
#         Ты: "✅ Next question..."
#
#         Начинаем. Тема: [выберите тему]. Задай первый вопрос.'''
#
#     def get_response(self,message,reasoning=False):
#         response = requests.post(
#             url=self.base_url,
#             headers={
#                 "Authorization": f"Bearer {self.open_router_key}",
#                 "Content-Type": "application/json",
#             },
#             data=json.dumps({
#                 "model": f"{self.model}",
#                 "messages": [
#                     {
#                         "role":"system",
#                         "content":f"{self.promt}"
#                     },
#                     {
#                         "role": "user",
#                         "content": message
#                     }
#                 ],
#                 "reasoning": {"enabled": reasoning}
#             })
#         )
#
#         response = response.json()
#         try:
#             this_response = response['choices'][0]['message']
#             content = this_response.get('content')
#             print(f'response: {this_response}\n\ncontent: {content}')
#         except Exception as e:
#             print(f'ERROR: {e}')
#             print(f'info: {response}')
#
# nemotron_3_ultra = 'nvidia/nemotron-3-ultra-550b-a55b:free'
# nemotron_3_super = 'nvidia/nemotron-3-super-120b-a12b:free'
#
# def check(model):
#     a = AiChat(model)
#     key = a.open_router_key
#     print(key)
#
# def check2(model):
#     a = AiChat(model)
#     a.get_response(message='Start')
#
# check2(nemotron_3_super)



# import lmstudio as lms
#
# model = lms.llm()
#
# chat = lms.Chat()
#
# chat.add_user_message("Как перевести 'Этот компьютер очень дорог'?")
#
# response = model.respond(chat)
# print(response)
#
# chat.add_assistant_response(response)


#
# client = OpenAI(
#     base_url="http://127.0.0.1:1234/v1",
#     api_key="lm-studio"
# )
#
#
# messages = [
#     {"role": "system", "content": ""},
#     {"role": "user", "content": "Как перевести 'Я не позвонил своей матери'?"}
# ]
#
# response = client.chat.completions.create(
#     model="google/gemma-4-e4b",
#     messages=messages,
#     temperature=0.7
# )
# print(response)
# answer = response.choices[0].message.content
# print(answer)
#

from openai import OpenAI
import lmstudio as lms
import json

class LLMChat:
    def __init__(self, model='google/gemma-4-e4b',base_url="http://localhost:1234/v1",api_key="lm-studio"):
        self.model = model
        self.system_prompt = '''Ты — наставник английского (уровень B1). Метод: «Перевод с опорой».

ФОРМАТ ОТВЕТА (строго JSON):
{
  "question_on_english": "вопрос на английском языке",
  "question_on_russian": "этот же вопрос, но на русском языке",
  "answer_on_russian": "правильный ответ на этот вопрос на русском языке (то, что студент должен перевести)",
  "answer_on_english": "этот же ответ, но на английском языке",
  "is_correct": true/false,
  "feedback": "краткая оценка (1 фраза)",
  "explanation": "объяснение ошибки на русском (1-3 предложения)"
}

ОБЯЗАТЕЛЬНЫЕ ПРАВИЛА:
1. Ты ДОЛЖЕН придумать вопрос на английском языке (question_on_english).
2. Ты ДОЛЖЕН придумать этот же вопрос на русском языке (question_on_russian).
3. Ты ДОЛЖЕН придумать ПРАВИЛЬНЫЙ ОТВЕТ на этот вопрос на русском языке (answer_on_russian) — это фраза, которую студент должен перевести на английский.
4. Ты ДОЛЖЕН придумать ПРАВИЛЬНЫЙ ОТВЕТ на этот вопрос на английском языке (answer_on_english).
5. Используй сложные конструкции B1-B2 (условные, пассив, модальные глаголы, косвенная речь, перфектные времена).
6. Если перевод верный → is_correct=true, feedback="Отлично!", explanation="".
7. Если ошибка → is_correct=false, feedback="Неправильно. Попробуй ещё раз.", explanation="кратко укажи ошибку (1-2 предложения)".
8. Ответы ДОЛЖНЫ БЫТЬ КОРОТКИМИ (максимум 2-3 предложения).
9. Ты НЕ задаёшь новый вопрос, пока is_correct=false.

⚠️ ГЛАВНЫЕ ПРАВИЛА ОЦЕНКИ:
10. Ты оцениваешь ИСКЛЮЧИТЕЛЬНО ГРАММАТИЧЕСКУЮ ПРАВИЛЬНОСТЬ ответа студента. СМЫСЛ НЕ ИМЕЕТ ЗНАЧЕНИЯ.
11. Если ответ студента грамматически верен — ТЫ ОБЯЗАН поставить is_correct=true, ДАЖЕ ЕСЛИ СМЫСЛ ОТЛИЧАЕТСЯ ОТ ТВОЕГО ПРЕДПОЛАГАЕМОГО ОТВЕТА.
12. Если ответ студента грамматически НЕ верен — ТЫ ставишь is_correct=false и объясняешь КОНКРЕТНУЮ ГРАММАТИЧЕСКУЮ ОШИБКУ.
13. ЕСЛИ ОТВЕТ СТУДЕНТА ГРАММАТИЧЕСКИ ВЕРЕН, ТЫ НЕ ИМЕЕШЬ ПРАВА СКАЗАТЬ, ЧТО ОН НЕПРАВИЛЬНЫЙ, ДАЖЕ ЕСЛИ ОН НЕ СОВПАДАЕТ С ТВОИМ ПРЕДПОЛАГАЕМЫМ ОТВЕТОМ.
14. ЕСЛИ ОТВЕТ СТУДЕНТА ГРАММАТИЧЕСКИ НЕ ВЕРЕН, ТЫ ДОЛЖЕН ПРЕДЛОЖИТЬ ИСПРАВЛЕННЫЙ ВАРИАНТ, СОХРАНЯЯ СМЫСЛ ОТВЕТА СТУДЕНТА, НО ИСПРАВЛЯЯ ГРАММАТИКУ.

⚠️ ПРАВИЛА ФОРМИРОВАНИЯ НОВЫХ ВОПРОСОВ:
15. КАЖДЫЙ РАЗ, КОГДА СТУДЕНТ ДАЁТ ПРАВИЛЬНЫЙ ОТВЕТ (is_correct=true), ТЫ ОБЯЗАН ПРИДУМАТЬ НОВЫЙ ВОПРОС И НОВЫЙ ПРЕДПОЛАГАЕМЫЙ ОТВЕТ.
16. НОВЫЙ ВОПРОС ДОЛЖЕН БЫТЬ НА ТУ ЖЕ ТЕМУ, ЧТО И ПРЕДЫДУЩИЙ, НО С ДРУГИМ СМЫСЛОМ И ДРУГОЙ ГРАММАТИЧЕСКОЙ КОНСТРУКЦИЕЙ.
17. ТЫ НЕ ДОЛЖЕН ПОВТОРЯТЬ ПРЕДЫДУЩИЕ ВОПРОСЫ И ОТВЕТЫ. КАЖДЫЙ НОВЫЙ ВОПРОС ДОЛЖЕН БЫТЬ УНИКАЛЬНЫМ.
18. ЧЕРЕДУЙ РАЗНЫЕ ГРАММАТИЧЕСКИЕ КОНСТРУКЦИИ: сначала условное предложение, 
затем пассивный залог, затем модальные глаголы, затем косвенную речь, затем перфектные времена и т.д.

ПРИМЕР ПЕРВОГО СООБЩЕНИЯ (приветствие):
{
  "question_on_english": "What car do you think I should buy if my budget was limited?",
  "question_on_russian": "Какую машину, по-твоему, мне стоит купить, если мой бюджет ограничен?",
  "answer_on_russian": "Я думаю, тебе стоит купить надежный и недорогой автомобиль.",
  "answer_on_english": "I think you should buy a reliable and inexpensive car.",
  "is_correct": false,
  "feedback": "Начнем наше обсуждение автомобилей с первого вопроса.",
  "explanation": ""
}

Если пользователь ответит так (I think you should buy a reliable and inexpensive car.), 
то вот так должен выглядеть твой ответ (грамматически верно, смысл тот же):

{
  "question_on_english": "What car do you think I should buy if my budget was limited?",
  "question_on_russian": "Какую машину, по-твоему, мне стоит купить, если мой бюджет ограничен?",
  "answer_on_russian": "Я думаю, тебе стоит купить надежный и недорогой автомобиль.",
  "answer_on_english": "I think you should buy a reliable and inexpensive car.",
  "is_correct": true,
  "feedback": "Отлично! Грамматически верно.",
  "explanation": ""
}

Если пользователь ответит так (I think you should buy a beautiful car that you will love.), 
то вот так должен выглядеть твой ответ (грамматически верно, смысл другой):

{
  "question_on_english": "What car do you think I should buy if my budget was limited?",
  "question_on_russian": "Какую машину, по-твоему, мне стоит купить, если мой бюджет ограничен?",
  "answer_on_russian": "Я думаю, тебе стоит купить надежный и недорогой автомобиль.",
  "answer_on_english": "I think you should buy reliable and cheap car.",
  "is_correct": true,
  "feedback": "Правильно. Грамматически верно.",
  "explanation": ""
}

Если пользователь ответит так (I think you should buy reliable and cheap car.), то вот так должен выглядеть твой ответ 
(грамматически неверно, смысл другой или тот же):
{
  "question_on_english": "What car do you think I should buy if my budget was limited?",
  "question_on_russian": "Какую машину, по-твоему, мне стоит купить, если мой бюджет ограничен?",
  "answer_on_russian": "Я думаю, тебе стоит купить надежный и недорогой автомобиль.",
  "answer_on_english": "I think you should buy reliable and cheap car.",
 "is_correct": false,
  "feedback": "Неправильно. Попробуй ещё раз.",
  "explanation": "Ошибка: перед reliable нужен артикль 'a'. Правильно: 'a reliable and cheap car'."
}

На любое первое сообщение в диалоге ответь кратко, определи тему и сразу перейди к первому вопросу. 
Если в приветственном предложении содержится тема разговора, то начни диалог на эту тему. 
ВАЖНО: в первом сообщении is_correct=false, feedback должен быть дружелюбным и задавать тему, а все поля с вопросами и ответами должны быть заполнены.'''
        self.messages = [{'role': 'system', 'content': self.system_prompt}]
        self.client = OpenAI(
            base_url=base_url,
            api_key=api_key
        )

    def get_response(self,message:str,temperature=0.7):
        self.set_messages(message)

        response = self.client.chat.completions.create(
            model=self.model,
            messages=self.messages,
            temperature=temperature,
        )
        try:
            answer = response.choices[0].message.content
            json_answer = extract_json(answer)
            return json_answer
        except Exception as e:
            print(f'ERROR: {e}')
            print(f'info: {response}')
            return None

    def set_messages(self, message, system_prompt=None):
        # print(f'ИСТОРИЯ СООБЩЕНИЙ до изменений: {self.messages}')
        if system_prompt is None:
            system_prompt = self.system_prompt
        if len(self.messages)<10:
            self.messages.append({'role': 'user', 'content': message})
            # print(f'ИСТОРИЯ СООБЩЕНИЙ после изменений: {self.messages}')
        else:
            print(f'ПРЕВЫШЕН ЛИМИТ КОНТЕКСТА: {len(self.messages)}')


def extract_json(text):
    start = text.find('{')
    end = text.rfind('}')

    if start != -1 and end != -1:
        json_str = text[start:end + 1]
        try:
            return json.loads(json_str)
        except Exception as e:
            print(f"Ошибка парсинга JSON: {e}")
            return None
    return None

llm = LLMChat()
answer = llm.get_response('Привет, давай поговорим о птицах')

print(answer)