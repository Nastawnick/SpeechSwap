export function openSidePanel() {
    document.getElementById('right-side-panel').classList.add('active');
    document.getElementById('panel-backdrop').classList.add('active');
}

export function closeSidePanel() {
    document.getElementById('right-side-panel').classList.remove('active');
    document.getElementById('panel-backdrop').classList.remove('active');
}

export function setupPanelCloseOnOutsideClick() {
    document.addEventListener('click', event => {
        const sidePanel = document.getElementById('right-side-panel');
        const target = event.target;

        if (!sidePanel.classList.contains('active') || sidePanel.contains(target) || target.closest('.history-element')) {
            return;
        }
        closeSidePanel();
    });
}
