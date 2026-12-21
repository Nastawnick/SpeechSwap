export async function fetchStatistics(statisticsUrl, userId = '') {
    const url = new URL(statisticsUrl, window.location.origin);
    const pageUrl = new URL(window.location.href);
    if (userId) {
        url.searchParams.set('user_id', userId);
        pageUrl.searchParams.set('user_id', userId);
    } else {
        pageUrl.searchParams.delete('user_id');
    }
    window.history.replaceState(null, '', pageUrl);

    const response = await fetch(url, { credentials: 'include', cache: 'no-store' });
    if (!response.ok) {
        throw new Error(`HTTP ${response.status}`);
    }

    return await response.json();
}
