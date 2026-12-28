(() => {
  const front = document.getElementById('rounds-front');
  const check = front?.querySelector('.check');
  if (!check || typeof pycmd !== 'function') return;
  const observer = new MutationObserver(() => {
    if (front.dataset.step !== 'review') return;
    observer.disconnect();
    const selected = front.querySelector('button[data-key][aria-pressed="true"]')?.dataset.key;
    const key = front.querySelector('.key')?.textContent.trim().toUpperCase();
    if (/^[A-D]$/.test(selected) && /^[A-D]$/.test(key)) {
      pycmd('ganap-choice:__ATTEMPT__:' + selected + ':' + key);
    }
  });
  observer.observe(front, {attributes:true, attributeFilter:['data-step']});
})();
