export function renderHistory(tasks, onHistoryClick) {
    const historyTableBody = document.getElementById('history-table-body');
    for (const server_message of [...tasks].reverse()) {
        if (!server_message.user_answers.length) continue;
        const tr = document.createElement('tr');
        const date = document.createElement('td');
        date.textContent = new Date(server_message.message_date).toLocaleString();
        const historyItem = document.createElement('td');
        historyItem.textContent = server_message.message_text;
        tr.className = 'history-element';
        tr.appendChild(date);
        tr.appendChild(historyItem);
        tr.addEventListener('click', onHistoryClick);
        historyTableBody.appendChild(tr);
    }
}
