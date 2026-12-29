async function sendPrompt(q) {
  if (!startTime) startTime = Date.now();
  addUserMsg(q);
  const botDiv = createBotStreamDiv();
  const bodyEl = botDiv.querySelector('.body');
  const elapsedSec = Math.floor((Date.now() - startTime) / 1000);
  const chat = document.getElementById('chat');

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: q, history })
    });

    const data = await res.json().catch(() => ({}));
    const text = res.ok ? (data.reply || 'No reply') : (data.error || `HTTP ${res.status}`);

    bodyEl.innerHTML = formatReply(text);
    chat.scrollTop = chat.scrollHeight;

    if (res.ok) {
      history.push({ role: 'user', text: q }, { role: 'model', text });
    }

    const entry = { query: q, elapsed_sec: elapsedSec, reply: text };
    logs.push(entry);
    attachFooter(botDiv, elapsedSec, entry);
  } catch (err) {
    const msg = err?.message || 'Server se connect nahi ho paya.';
    bodyEl.innerHTML = `<p>${escapeHtml(msg)}</p>`;
    attachFooter(botDiv, elapsedSec, { query: q, error: msg });
  }
}