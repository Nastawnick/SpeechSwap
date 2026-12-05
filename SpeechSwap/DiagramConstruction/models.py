from django.db import models
from django.conf import settings


class Theme(models.Model):
    title = models.CharField(max_length=50)
    description = models.CharField(max_length=300)

    class Meta:
        managed = False
        db_table = 'AiDialog_theme'

    def __str__(self):
        return f'{self.title}'    


class Mistake(models.Model):
    title = models.CharField(max_length=50)
    description = models.CharField(max_length=300)

    class Meta:
        managed = False
        db_table = 'AiDialog_mistake'

    def __str__(self):
        return f'{self.title}'    


class TaskFromServer(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='task_from_servers')
    message_text = models.CharField(max_length=1000)
    expected_response = models.CharField(max_length=1000)
    themes = models.ManyToManyField(Theme)
    message_date = models.DateTimeField(auto_now_add=True)

    class Meta:
        managed = False
        db_table = 'AiDialog_taskfromserver'

    def __str__(self):
        return f'message {self.pk} to {self.user}'


class UserAnswer(models.Model):
    server_message = models.OneToOneField(TaskFromServer, on_delete=models.CASCADE, related_name='user_answers')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='user_answers')
    message_text = models.CharField(max_length=1000)
    message_length = models.IntegerField()
    message_date = models.DateTimeField(auto_now_add=True)
    correct = models.BooleanField(default=False)

    class Meta:
        managed = False
        db_table = 'AiDialog_useranswer'

    def __str__(self):
        return f'message {self.pk} from {self.user}'    


class UserMistake(models.Model):
    user_message = models.ForeignKey(UserAnswer, on_delete=models.CASCADE)
    mistake = models.ForeignKey(Mistake, on_delete=models.CASCADE)

    class Meta:
        managed = False
        db_table = 'AiDialog_usermistake'

    def __str__(self):
        return f'mistake {self.pk} of {self.user_message.user}'