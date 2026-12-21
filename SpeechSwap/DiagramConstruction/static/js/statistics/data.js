export function normalizeTasks(data) {
    return data.task_from_servers.map(task => ({
        ...task,
        user_answers: Array.isArray(task.user_answers)
            ? task.user_answers
            : task.user_answers ? [task.user_answers] : [],
    }));
}

export function collectReplies(tasks) {
    return tasks.flatMap(task => task.user_answers);
}

export function countCompletedTasksPerDay(tasks) {
    const completedTasksPerDay = new Map();
    for (const task of tasks) {
        if (!task.user_answers.length) continue;

        // Считаем по дате ответа — занятием считается день, когда пользователь отвечал
        const answerDate = new Date(task.user_answers[0].message_date);
        if (Number.isNaN(answerDate.getTime())) {
            throw new Error('Получена некорректная дата занятия');
        }

        const day = new Date(
            answerDate.getFullYear(),
            answerDate.getMonth(),
            answerDate.getDate()
        ).getTime();
        completedTasksPerDay.set(day, (completedTasksPerDay.get(day) || 0) + 1);
    }
    return completedTasksPerDay;
}

export function buildLast30Days() {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Array.from({ length: 30 }, (_, i) => {
        const day = new Date(today);
        day.setDate(today.getDate() - 29 + i);
        return day.getTime();
    });
}

export function collectTopicCounts(tasks) {
    const topicCounts = new Map();
    for (const task of tasks) {
        for (const theme of task.themes) {
            topicCounts.set(theme.title, (topicCounts.get(theme.title) || 0) + 1);
        }
    }
    return {
        titles: [...topicCounts.keys()],
        values: [...topicCounts.values()],
    };
}

export function buildTopicColors(values) {
    const maxCount = Math.max(0, ...values);
    const minCount = values.length ? Math.min(...values) : 0;
    return values.map(count => {
        if (count === maxCount) return '#4caf50';
        if (count === minCount) return '#f44336';
        return '#4a90e2';
    });
}
