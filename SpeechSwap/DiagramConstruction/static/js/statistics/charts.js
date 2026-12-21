import { buildLast30Days, buildTopicColors } from './data.js';

export function createCharts(chartInstances, data) {
    const { replies, correct, incorrect, completedTasksPerDay, topicCounts } = data;
    const { titles: topicTitles, values: topicValues } = topicCounts;

    chartInstances.push(new Chart(document.getElementById('correctnessChart'), {
        type: 'doughnut',
        data: {
            labels: ['Правильные', 'Неправильные'],
            datasets: [{
                data: [correct, incorrect],
                backgroundColor: ['#4caf50', '#f44336'],
            }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: {
                legend: { position: 'right' }
            }
        }
    }));

    chartInstances.push(new Chart(document.getElementById('tasksPerDayChart'), {
        type: 'line',
        data: {
            labels: buildLast30Days().map(day => new Date(day).toLocaleDateString()),
            datasets: [{
                label: 'Количество занятий',
                data: buildLast30Days().map(day => completedTasksPerDay.get(day) || 0),
                borderColor: '#4a90e2',
                backgroundColor: 'rgba(74, 144, 226, 0.2)',
                pointRadius: 6,
            }]
        },
        options: {
            maintainAspectRatio: false,
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: { stepSize: 1 },
                },
                x: {
                    title: { display: true, text: 'День' }
                }
            },
            plugins: {
                title: { display: true, text: 'Количество занятий по дням' }
            }
        }
    }));

    chartInstances.push(new Chart(document.getElementById('lengthLineChart'), {
        type: 'line',
        data: {
            labels: replies.map((_, i) => `Ответ ${i + 1}`),
            datasets: [{
                label: 'Длина ответа (количество слов)',
                data: replies.map(r => r.message_length),
                borderColor: '#4a90e2',
                backgroundColor: 'rgba(74, 144, 226, 0.2)',
                fill: true,
                tension: 0.3,
                pointRadius: 6,
                pointBackgroundColor: replies.map(r =>
                    r.correct ? '#4caf50' : '#f44336'
                ),
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
            }]
        },
        options: {
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    onClick: () => {}
                },
                tooltip: {
                    callbacks: {
                        afterLabel: (ctx) => {
                            const replie = replies[ctx.dataIndex];
                            return replie.correct ? 'Правильно' : 'Неправильно';
                        }
                    }
                }
            }
        }
    }));

    chartInstances.push(new Chart(document.getElementById('topicsChart'), {
        type: 'bar',
        data: {
            labels: topicTitles,
            datasets: [{
                label: 'Количество заданий',
                data: topicValues,
                backgroundColor: buildTopicColors(topicValues),
            }]
        },
        options: {
            maintainAspectRatio: false,
            scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
            plugins: {
                title: { display: true, text: 'Изученные темы' },
                legend: { display: false },
            }
        }
    }));
}
