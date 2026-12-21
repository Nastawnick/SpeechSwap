from django.db import models
from django.conf import settings


class Theme(models.Model):
    title = models.CharField(max_length=50)
    description = models.CharField(max_length=300)

    def __str__(self):
        return f'{self.title}'    


class Mistake(models.Model):
    title = models.CharField(max_length=50)
    description = models.CharField(max_length=300)

    def __str__(self):
        return f'{self.title}'    


class TaskFromServer(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='task_from_servers')
    message_text = models.CharField(max_length=1000)
    expected_response = models.CharField(max_length=1000)
    themes = models.ManyToManyField(Theme)
    message_date = models.DateTimeField(auto_now_add=True)
    practice_session = models.ForeignKey(
        'PracticeSession',
        related_name='tasks',
        null=True,
        on_delete=models.SET_NULL,
    )
    position = models.PositiveIntegerField(null=True, blank=True)

    def __str__(self):
        return f'message {self.pk} to {self.user}'


class UserAnswer(models.Model):
    server_message = models.ForeignKey(TaskFromServer, on_delete=models.CASCADE, related_name='user_answers')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='user_answers')
    message_text = models.CharField(max_length=1000)
    message_length = models.IntegerField()
    message_date = models.DateTimeField(auto_now_add=True)
    correct = models.BooleanField(default=False)
    feedback = models.TextField(blank=True, default='')

    def __str__(self):
        return f'message {self.pk} from {self.user}'    


class UserMistake(models.Model):
    user_message = models.ForeignKey(UserAnswer, on_delete=models.CASCADE, related_name='user_mistakes')
    mistake = models.ForeignKey(Mistake, on_delete=models.CASCADE)

    def __str__(self):
        return f'mistake {self.pk} of {self.user_message.user}'

class PracticeSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='practice_sessions')
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f'practice session {self.pk} of {self.user} (active={self.is_active})'
