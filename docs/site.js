const tabs = [...document.querySelectorAll('[role="tab"]')];
const panels = [...document.querySelectorAll('[role="tabpanel"]')];

function selectPlatform(tab) {
  for (const item of tabs) {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
  }
  for (const panel of panels) panel.hidden = panel.id !== tab.getAttribute('aria-controls');
  document.getElementById('copy-status').textContent = 'Ready when you are.';
}

for (const tab of tabs) {
  tab.addEventListener('click', () => selectPlatform(tab));
  tab.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    const direction = event.key === 'ArrowRight' ? 1 : -1;
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? tabs.length - 1
      : (tabs.indexOf(tab) + direction + tabs.length) % tabs.length;
    selectPlatform(tabs[index]);
    tabs[index].focus();
  });
}

document.getElementById('copy-commands').addEventListener('click', async () => {
  const panel = panels.find(item => !item.hidden);
  const status = document.getElementById('copy-status');
  try {
    await navigator.clipboard.writeText(panel.querySelector('code').textContent);
    status.textContent = 'Copied. Run these in the project folder.';
  } catch {
    status.textContent = 'Select the commands above to copy them.';
  }
});
