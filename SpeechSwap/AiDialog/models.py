from django.db import models
from django.contrib.auth.models import AbstractUser

class User(AbstractUser):
    def __str__(self):
        return self.username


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
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='server_messages')
    message_text = models.CharField(max_length=1000)
    expected_response = models.CharField(max_length=1000)
    themes = models.ManyToManyField(Theme)
    message_date = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f'message {self.pk} to {self.user}'


class UserAnswer(models.Model):
    server_message = models.ForeignKey(TaskFromServer, on_delete=models.CASCADE, related_name='user_messages')
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name='user_messages')
    message_text = models.CharField(max_length=1000)
    message_length = models.IntegerField()
    message_date = models.DateTimeField(auto_now_add=True)
    correct = models.BooleanField(default=False)

    def __str__(self):
        return f'message {self.pk} from {self.user}'    


class UserMistake(models.Model):
    user_message = models.ForeignKey(UserAnswer, on_delete=models.CASCADE)
    mistake = models.ForeignKey(Mistake, on_delete=models.CASCADE)

    def __str__(self):
        return f'mistake {self.pk} of {self.user_message.user}'