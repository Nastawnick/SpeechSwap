fetch('/charts/api/statistics/', { credentials: 'include' })
    .then(response => {
        if (!response.ok) throw new Error('HTTP ' + response.status);
        return response.json();
    })
    .then(data => {
        document.getElementById('username').textContent = data.username;

        const replies = (data.task_from_servers).map(task => task.user_answers).filter(Boolean);
        console.log('replies: ', replies);
        const correct   = replies.filter(replie => replie.correct).length;//?
        const incorrect = replies.length - correct;
        const topicCounts = new Map();
        const mistakeCounts = new Map();

        for (const task of data.task_from_servers) {
            for (const theme of task.themes) {
                topicCounts.set(theme.title, (topicCounts.get(theme.title) || 0) + 1);
            }
        }

        for (const reply of replies) {
            for (const userMistake of reply.mistakes) {
                const title = userMistake.mistake.title;
                mistakeCounts.set(title, (mistakeCounts.get(title) || 0) + 1);
            }
        }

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
                plugins: { title: { display: true, text: 'Правильность ответов' } }
            }
        });

        new Chart(document.getElementById('summaryChart'), {
            type: 'bar',
            data: {
                labels: ['Всего', 'Правильных', 'Неправильных'],
                datasets: [{
                    label: 'Количество',
                    data: [replies.length, correct, incorrect],
                    backgroundColor: ['#4a90e2', '#4caf50', '#f44336'],
                }]
            },
            options: {
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                plugins: { legend: { display: false }, title: { display: true, text: 'Правильность ответов в виде "bar"' } }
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
                scales: {
                    y: {
                        beginAtZero: true,
                        title: { display: true, text: 'Длина ответа' }
                    },
                    x: {
                        title: { display: true, text: 'Сообщения' }
                    }
                },
                plugins: {
                    title: { display: true, text: 'Длина ответов пользователя' },
                    tooltip: {
                        callbacks: {
                            afterLabel: (ctx) => {
                                const r = replies[ctx.dataIndex];
                                return r.correct ? 'Правильно' : 'Неправильно';
                            }
                        }
                    }
                }
            }
        });

        new Chart(document.getElementById('topicsChart'), {
            type: 'bar',
            data: {
                labels: [...topicCounts.keys()],
                datasets: [{
                    label: 'Количество заданий',
                    data: [...topicCounts.values()],
                    backgroundColor: '#4a90e2',
                }]
            },
            options: {
                scales: { y: { beginAtZero: true, ticks: { stepSize: 1 } } },
                plugins: {
                    title: { display: true, text: 'Изученные темы' },
                    legend: { display: false },
                }
            }
        });

        new Chart(document.getElementById('mistakesChart'), {
            type: 'bar',
            data: {
                labels: [...mistakeCounts.keys()],
                datasets: [{
                    label: 'Количество ошибок',
                    data: [...mistakeCounts.values()],
                    backgroundColor: '#f44336',
                }]
            },
            options: {
                indexAxis: 'y',
                scales: { x: { beginAtZero: true, ticks: { stepSize: 1 } } },
                plugins: {
                    title: { display: true, text: 'Допущенные ошибки' },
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

