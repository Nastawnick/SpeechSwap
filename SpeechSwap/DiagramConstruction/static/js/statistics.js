fetch('/charts/api/statistics/', { credentials: 'include' })
    .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
    })
    .then(data => {
        const username = document.getElementById('username');
        if (username) username.textContent = data.username;

        const replies = (data.task_from_servers).map(task => task.user_answers).filter(Boolean);
        const completedTasksPerDay = new Map();
        for (const task of data.task_from_servers) {
            if (!task.user_answers) continue;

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

        for (const task of data.task_from_servers) {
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
        for (const server_message of data.task_from_servers) {
            const tr = document.createElement('tr')
            if (server_message.user_answers == null) continue;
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
        


        new Chart(document.getElementById('correctnessChart'), {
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
        });

        new Chart(document.getElementById('tasksPerDayChart'), {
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
        });

        new Chart(document.getElementById('lengthLineChart'), {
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
        });

        new Chart(document.getElementById('topicsChart'), {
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
        });
    })
    .catch(err => {
        document.body.insertAdjacentHTML('beforeend',
            `<p class="error">Ошибка: ${err.message}</p>`);
    });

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

