import { fetchStatistics } from './statistics/api.js';
import { renderStatistics } from './statistics/render.js';
import { setupPanelCloseOnOutsideClick } from './statistics/panel.js';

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
    if (statisticsStatus) {
        statisticsStatus.textContent = ' - загружаем...';
        statisticsStatus.classList.remove('error');
    }

    if (userSelect) {
        userSelect.disabled = true;
    }

    try {
        const data = await fetchStatistics(statisticsUrl, userId);
        chartInstances.forEach(chart => chart.destroy());
        chartInstances.length = 0;
        document.getElementById('history-table-body').replaceChildren();
        renderStatistics(data, chartInstances);
        if (statisticsStatus) {
            statisticsStatus.textContent = ` - ${data.username}`;
            statisticsStatus.classList.remove('error');
        }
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
            statisticsStatus.textContent = ` - ошибка загрузки: ${error.message}`;
            statisticsStatus.classList.add('error');
        }
    } finally {
        if (userSelect) {
            userSelect.disabled = false;
        }
    }
}

if (userSelect) {
    userSelect.addEventListener('change', () => loadStatistics(userSelect.value));
}

setupPanelCloseOnOutsideClick();

// Обновляем статистику при возврате на вкладку, чтобы показать новые ответы
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        loadStatistics(userSelect ? userSelect.value : '');
    }
});

loadStatistics();
