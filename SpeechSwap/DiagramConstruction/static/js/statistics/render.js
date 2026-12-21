import {
    normalizeTasks,
    collectReplies,
    countCompletedTasksPerDay,
    collectTopicCounts,
} from './data.js';
import { createCharts } from './charts.js';
import { renderHistory } from './history.js';
import { openSidePanel } from './panel.js';

export function renderStatistics(data, chartInstances) {
    const errorMessage = document.getElementById('statistics-error');
    if (errorMessage) {
        errorMessage.remove();
    }

    const username = document.getElementById('username');
    if (username) username.textContent = data.username;

    const tasks = normalizeTasks(data);
    const replies = collectReplies(tasks);
    const correct = replies.filter(replie => replie.correct).length;
    const incorrect = replies.length - correct;
    const completedTasksPerDay = countCompletedTasksPerDay(tasks);
    const topicCounts = collectTopicCounts(tasks);

    renderHistory(tasks, openSidePanel);

    createCharts(chartInstances, {
        replies,
        correct,
        incorrect,
        completedTasksPerDay,
        topicCounts,
    });
}
