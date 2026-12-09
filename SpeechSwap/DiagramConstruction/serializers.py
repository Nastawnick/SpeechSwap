from rest_framework import serializers
from AiDialog.models import User
from .models import TaskFromServer, UserAnswer, UserMistake, Mistake, Theme

class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ['id', 'username']

class ThemeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Theme
        fields = ['id', 'title']

class MistakeSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mistake
        fields = ['id', 'title']

class UserMistakeSerializer(serializers.ModelSerializer):
    mistake = MistakeSerializer(read_only=True)

    class Meta:
        model = UserMistake
        fields = ['mistake']

class UserAnswerSerializer(serializers.ModelSerializer):
    mistakes = UserMistakeSerializer(
        source='usermistake_set',
        many=True,
        read_only=True,
    )

    class Meta:
        model = UserAnswer
        fields = ['message_text', 'message_length', 'correct', 'mistakes']

class TaskFromServerSerializer(serializers.ModelSerializer):
    themes = ThemeSerializer(many=True, read_only=True)
    user_answers = serializers.SerializerMethodField()

    def get_user_answers(self, task: TaskFromServer):
        try:
            answer = task.user_answers
        except UserAnswer.DoesNotExist:
            return []
        return [UserAnswerSerializer(answer, context=self.context).data]

    class Meta:
        model = TaskFromServer
        fields = ['message_text', 'message_date', 'themes', 'user_answers']


class StatisticsSerializer(serializers.ModelSerializer):
    task_from_servers = TaskFromServerSerializer(many=True, read_only=True)

    class Meta:
        model = User
        fields = ['username', 'task_from_servers']