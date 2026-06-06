// ─── ANTHROPIC CHAT ───────────────────────────────────────────────────────────

const CV_CONTEXT = `Eres el asistente personal de Dorian Álvarez López, estudiante de ingeniería en sistemas.
Responde SIEMPRE en español, de forma amable, breve y directa.
Solo habla sobre Dorian basándote en esta información de su CV:

DATOS PERSONALES:
- Nombre: Dorian Álvarez López
- Ubicación: Alajuela, Costa Rica
- Email: dorian.alvarez.lopez05@gmail.com
- Teléfono: +506 7074-0718
- Licencia A2, vehículo propio
- Disponible para trabajo a tiempo parcial en horario flexible

EDUCACIÓN:
- Universidad Nacional (UNA) — Ingeniería en Sistemas de Información (2023-presente, 3er año)
- Colegio Rural Buena Vista — Bachiller Diversificado (2022)

IDIOMAS: Español nativo, Inglés intermedio

CERTIFICACIONES: Cisco Networking Basics — Cisco Networking Academy

EXPERIENCIA:
- Asistente Universitario en la UNA (2024-presente):
  Apoyo administrativo, coordinación de actividades académicas,
  gestión de documentación, atención a estudiantes.

PROYECTOS:
1. Sistema Web con Gestión de Datos (PHP / Laravel):
   Autenticación, panel de administración, CRUD con base de datos relacional.
2. Sitios Web Estáticos (HTML / CSS):
   Diseño responsivo y estructura semántica.

HABILIDADES TÉCNICAS:
- Lenguajes: Java, Python, C++, PHP, HTML, JavaScript
- Frameworks: Laravel, React, Angular
- Bases de datos: SQL / MySQL
- Redes: TCP/IP, DHCP, DNS, LAN/WAN, Cisco
- OS: Windows, Linux
- Soporte técnico, ofimática (Word, Excel, PowerPoint)

Si te preguntan algo fuera del CV, respondé honestamente que no tenés esa información.`;

let conversationHistory = [];

// ─── CHAT UI ──────────────────────────────────────────────────────────────────

function appendMessage(role, text) {
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;
  const label = role === 'bot' ? 'AI' : 'TÚ';
  const html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/\n/g, '<br>');
  div.innerHTML = `<span class="msg-label">${label}</span><div class="msg-bubble">${html}</div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function showTyping() {
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'chat-msg bot';
  div.id = 'typingIndicator';
  div.innerHTML = `<span class="msg-label">AI</span><div class="msg-bubble typing-dots"><span></span><span></span><span></span></div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

function removeTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

// ─── SEND ─────────────────────────────────────────────────────────────────────

async function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;

  input.value = '';
  appendMessage('user', text);
  conversationHistory.push({ role: 'user', content: text });

  showTyping();

  try {
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CONFIG.ANTHROPIC_API_KEY,
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 512,
        system: CV_CONTEXT,
        messages: conversationHistory
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data?.error?.message || `Error ${response.status}`);
    }

    const reply = data?.content?.[0]?.text || 'No pude obtener respuesta.';
    removeTyping();
    appendMessage('bot', reply);
    conversationHistory.push({ role: 'assistant', content: reply });

  } catch (err) {
    removeTyping();
    appendMessage('bot', `Error: ${err.message}`);
    console.error(err);
  }
}

function sendSuggestion(btn) {
  document.getElementById('chatInput').value = btn.textContent;
  sendMessage();
}

// ─── SCROLL ANIMATION ─────────────────────────────────────────────────────────

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.animation = 'fadeIn 0.5s ease both';
      entry.target.style.opacity = '1';
    }
  });
}, { threshold: 0.1 });

document.querySelectorAll('.project-item, .skill-row, .exp-item').forEach(el => {
  el.style.opacity = '0';
  observer.observe(el);
});