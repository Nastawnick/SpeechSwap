const statisticsLayout = document.querySelector('.statistics-layout');
const statisticsUrl = statisticsLayout.dataset.statisticsUrl;
const userSelect = document.getElementById('user-select');
const statisticsStatus = document.getElementById('statistics-status');
const chartInstances = [];

if (userSelect) {
    const requestedUserId = new URLSearchParams(window.location.search).get('user_id');
    const hasRequestedUser = Array.from(userSelect.options)
        .some(option => option.value === requestedUserId);
    if (requestedUserId && hasRequestedUser) {
        userSelect.value = requestedUserId;
    }
}

async function loadStatistics(userId = '') {
    const url = new URL(statisticsUrl, window.location.origin);
    const pageUrl = new URL(window.location.href);
    if (userId) {
        url.searchParams.set('user_id', userId);
        pageUrl.searchParams.set('user_id', userId);
    } else {
        pageUrl.searchParams.delete('user_id');
    }
    window.history.replaceState(null, '', pageUrl);

    if (statisticsStatus) {
        statisticsStatus.textContent = ' — загружаем...';
        statisticsStatus.classList.remove('error');
    }

    if (userSelect) {
        userSelect.disabled = true;
    }

    try {
        const response = await fetch(url, { credentials: 'include' });
        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        const data = await response.json();
        chartInstances.forEach(chart => chart.destroy());
        chartInstances.length = 0;
        document.getElementById('history-table-body').replaceChildren();
        renderStatistics(data);
    } catch (error) {
        console.error('Не удалось загрузить статистику:', error);
        let errorMessage = document.getElementById('statistics-error');
        if (!errorMessage) {
            errorMessage = document.createElement('p');
            errorMessage.id = 'statistics-error';
            errorMessage.className = 'error';
            document.body.appendChild(errorMessage);
        }
        errorMessage.textContent = `Не удалось загрузить статистику: ${error.message}`;
        if (statisticsStatus) {
            statisticsStatus.textContent = ` — ошибка загрузки: ${error.message}`;
            statisticsStatus.classList.add('error');
        }
    } finally {
        if (userSelect) {
            userSelect.disabled = false;
        }
    }
}

function renderStatistics(data) {
        const errorMessage = document.getElementById('statistics-error');
        if (errorMessage) {
            errorMessage.remove();
        }
        if (statisticsStatus) {
            statisticsStatus.textContent = ` — ${data.username}`;
            statisticsStatus.classList.remove('error');
        }

        const username = document.getElementById('username');
        if (username) username.textContent = data.username;

        const tasks = data.task_from_servers.map(task => ({
            ...task,
            user_answers: Array.isArray(task.user_answers)
                ? task.user_answers
                : task.user_answers ? [task.user_answers] : [],
        }));
        const replies = tasks.flatMap(task => task.user_answers);
        const completedTasksPerDay = new Map();
        for (const task of tasks) {
            if (!task.user_answers.length) continue;

            const taskDate = new Date(task.message_date);
            if (Number.isNaN(taskDate.getTime())) {
                throw new Error('Получена некорректная дата занятия');
            }

            const day = new Date(
                taskDate.getFullYear(),
                taskDate.getMonth(),
                taskDate.getDate()
            ).getTime();
            completedTasksPerDay.set(day, (completedTasksPerDay.get(day) || 0) + 1);
        }

        console.log('replies: ', replies);
        const correct   = replies.filter(replie => replie.correct).length;//?
        const incorrect = replies.length - correct;
        const topicCounts = new Map();
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const last30Days = Array.from({ length: 30 }, (_, i) => {
            const day = new Date(today);
            day.setDate(today.getDate() - 29 + i);
            return day.getTime();
        });

        for (const task of tasks) {
            for (const theme of task.themes) {
                topicCounts.set(theme.title, (topicCounts.get(theme.title) || 0) + 1);
            }
        }
        const topicTitles = [...topicCounts.keys()];
        const topicValues = [...topicCounts.values()];
        console.log(topicTitles, topicValues);
        const maxTopicCount = Math.max(0, ...topicValues);
        const minTopicCount = topicValues.length ? Math.min(...topicValues) : 0;
        const topicColors = topicValues.map(count => {
            if (count === maxTopicCount){
                return '#4caf50';
            }
            if (count === minTopicCount){
                return '#f44336';
            }
            return '#4a90e2';
        });

        const historyTableBody = document.getElementById('history-table-body');
        for (const server_message of [...tasks].reverse()) {
            const tr = document.createElement('tr')
            if (!server_message.user_answers.length) continue;
            const date = document.createElement('td');
            date.textContent = new Date(server_message.message_date).toLocaleString();
            const historyItem = document.createElement('td');
            historyItem.textContent = server_message.message_text;
            tr.className = 'history-element';
            tr.appendChild(date);
            tr.appendChild(historyItem);
            tr.addEventListener('click', showInfoByClick)
            historyTableBody.appendChild(tr);
        }
        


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
                labels: last30Days.map(day => new Date(day).toLocaleDateString()),
                datasets: [{
                    label: 'Количество занятий',
                    data: last30Days.map(day => completedTasksPerDay.get(day) || 0),
                    borderColor: '#4a90e2',
                    backgroundColor: 'rgba(74, 144, 226, 0.2)',
                    pointRadius: 6,
                }]
            },
            legend:{
                onClick:() => {}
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
                    legend:{
                        onClick:() => {}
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
                    backgroundColor: topicColors,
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

if (userSelect) {
    userSelect.addEventListener('change', () => loadStatistics(userSelect.value));
}

loadStatistics();

function showInfoByClick(){
    const sidePanel = document.getElementById('right-side-panel');
    sidePanel.classList.add('active');
    const panelBackdrop = document.getElementById('panel-backdrop');
    panelBackdrop.classList.add('active');
}

document.addEventListener('click', event => {
    const sidePanel = document.getElementById('right-side-panel');
    const target = event.target;

    if (!sidePanel.classList.contains('active') || sidePanel.contains(target) || target.closest('.history-element')){
        return;
    }
    sidePanel.classList.remove('active');
    const panelBackdrop = document.getElementById('panel-backdrop');
    panelBackdrop.classList.remove('active');
});

