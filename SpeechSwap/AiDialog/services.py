import os
import sys
# from email.contentmanager import set_message_content

from openai import OpenAI
import json
from .prompts import SYSTEM_PROMPT_GENERATION, SYSTEM_PROMPT_CHECK

class LLMChat:
    def __init__(self, model='google/gemma-4-e4b',base_url="http://localhost:1234/v1",api_key="lm-studio"):
        self.model = model
        self.system_prompt_generation = SYSTEM_PROMPT_GENERATION
        self.system_prompt_check = SYSTEM_PROMPT_CHECK

        self.client = OpenAI(
            base_url=base_url,
            api_key=api_key
        )

    def get_response(self,message:str, role:str = "user", temperature=0.7):
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                messages=[
                    {'role': 'system', 'content': SYSTEM_PROMPT_CHECK},
                    {'role': role, 'content': message}
                ],
                temperature=temperature,
            )
        except Exception as e:
            print(f'Ошибка при генерации ответа: {e}')
            return None

        try:
            answer = response.choices[0].message.content
            print(f'Ответ от модели сейчас на проверке: {answer}')
            json_answer = extract_json(answer)
            if self.check_response_format(json_answer):
                return json_answer
            else:
                print(f'Неверный формат ответа: {json_answer}')
                return None
        except Exception as e:
            print(f'Ошибка чтения ответа: {e}\nОтвет от модели: {answer}')
            return None

    def check_response_format(self, response):
        if not isinstance(response, dict):
            return False
        if 'is_correct' in response:
            return (
                isinstance(response['is_correct'], bool)
                and isinstance(response.get('feedback'), str)
                and isinstance(response.get('error_ids'), list)
            )
        if 'theme_id' not in response or 'tasks' not in response:
            return False
        if not isinstance(response['tasks'], list):
            return False
        for task in response['tasks']:
            if 'task_on_russian' not in task or 'answer_on_english' not in task:
                return False
        return True

def extract_json(text):
    start = text.find('{')
    end = text.rfind('}')

    if start != -1 and end != -1:
        json_str = text[start:end + 1]
        try:
            return json.loads(json_str)
        except Exception as e:
            print(f"Ошибка парсинга JSON: {e}\nТекст, вызвавший ошибку: {text}")
            return None
    return None

