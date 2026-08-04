import os
import sys
# from email.contentmanager import set_message_content

from openai import OpenAI
import lmstudio as lms
import json
from .prompts import SYSTEM_PROMPT

class LLMChat:
    def __init__(self, model='google/gemma-4-e4b',base_url="http://localhost:1234/v1",api_key="lm-studio"):
        self.model = model
        self.system_prompt = SYSTEM_PROMPT

        self.messages = [{'role': 'system', 'content': self.system_prompt}]
        self.client = OpenAI(
            base_url=base_url,
            api_key=api_key
        )

    def get_response(self,message:str, temperature=0.7):
        self.set_messages(message, 'user')
        # self.set_history(history)

        response = self.client.chat.completions.create(
            model=self.model,
            messages=self.messages,
            temperature=temperature,
        )
        try:
            answer = response.choices[0].message.content
            json_answer = extract_json(answer)
            self.set_messages(json.dumps(json_answer, ensure_ascii=False), 'assistant')
            return json_answer
        except Exception as e:
            print(f'ERROR: {e}')
            print(f'info: {response}')
            return None

    # def set_history(self, history):
    #     self.messages = history

    def set_messages(self, message, role, system_prompt=None):
        # print(f'ИСТОРИЯ СООБЩЕНИЙ до изменений: {self.messages}')
        if system_prompt is None:
            system_prompt = self.system_prompt
        self.messages.append({'role': role, 'content': message})
        if len(self.messages) > 10:
            # print(f'ИСТОРИЯ СООБЩЕНИЙ после изменений: {self.messages}')
            self.messages = self.messages[-10:]
        # print(f'ИСТОРИЯ СООБЩЕНИЙ: {self.messages}\n')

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