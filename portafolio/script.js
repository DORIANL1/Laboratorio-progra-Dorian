/* ═══════════════════════════════════════════════════════════════
   script.js — Lógica interactiva del portafolio
   Secciones:
     1. Barra de progreso de scroll
     2. Scrollspy (resalta el enlace de nav activo)
     3. Fade-in de elementos al hacer scroll
     4. Contexto del CV para la IA
     5. Funciones del chat (UI + llamada a la API de Anthropic)
═══════════════════════════════════════════════════════════════ */


/* ── 1. BARRA DE PROGRESO DE SCROLL ──────────────────────────
   Calcula qué porcentaje de la página se ha recorrido y
   actualiza el ancho del elemento #progress en tiempo real.
   { passive: true } mejora el rendimiento en scroll. */
const progressBar = document.getElementById('progress');

window.addEventListener('scroll', () => {
  // scrollY: píxeles desde el top | scrollHeight - innerHeight: máximo scrollable
  const pct = (window.scrollY / (document.body.scrollHeight - window.innerHeight)) * 100;
  progressBar.style.width = pct + '%';
}, { passive: true });


/* ── 2. SCROLLSPY ────────────────────────────────────────────
   IntersectionObserver detecta qué sección está visible en
   pantalla y añade la clase .active al enlace correspondiente
   en la navegación.
   - threshold: 0.35 → la sección debe estar 35% visible
   - rootMargin: recorta el área de detección (evita activar
     la siguiente sección demasiado pronto) */
const navLinks = document.querySelectorAll('.nav-links a');

const spy = new IntersectionObserver((entries) => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      // Quita .active de todos los links y se la pone solo al actual
      navLinks.forEach(a => {
        a.classList.toggle('active', a.getAttribute('href') === `#${e.target.id}`);
      });
    }
  });
}, { threshold: 0.35, rootMargin: '-10% 0px -50% 0px' });

// Observar todos los <section> y el <header> que tienen id
document.querySelectorAll('section[id], header[id]').forEach(s => spy.observe(s));


/* ── 3. FADE-IN DE ELEMENTOS AL SCROLL ───────────────────────
   Los elementos se ocultan (opacity:0) al cargar y aparecen
   con animación fadeUp cuando entran en el viewport.
   unobserve() elimina el observer tras la primera animación
   para no ejecutarla dos veces. El retraso escalonado
   (i * 0.04s) crea un efecto de cascada entre ítems. */
const fadeObserver = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.animation = 'fadeUp 0.5s ease both';
      entry.target.style.opacity = '1';
      fadeObserver.unobserve(entry.target); // animar solo una vez
    }
  });
}, { threshold: 0.06 }); // 6% visible ya dispara la animación

// Seleccionar los elementos que deben animarse al entrar en vista
document.querySelectorAll('.project-item, .skill-row, .tl-item, .meta-list li').forEach((el, i) => {
  el.style.opacity = '0'; // ocultar hasta que el observer los active
  el.style.animationDelay = `${i * 0.04}s`; // retraso escalonado por índice
  fadeObserver.observe(el);
});


/* ── 4. CONTEXTO DEL CV PARA LA IA ───────────────────────────
   Este texto es el "system prompt" enviado a Claude en cada
   conversación. Define la personalidad del asistente y le
   provee toda la información del CV de Dorian para que pueda
   responder preguntas sobre él. */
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

// Historial acumulativo de la conversación (enviado en cada petición
// para que la IA recuerde el contexto de mensajes anteriores)
let conversationHistory = [];


/* ── 5. FUNCIONES DEL CHAT ───────────────────────────────────── */

/**
 * appendMessage — Crea y agrega una burbuja de mensaje al chat.
 * @param {string} role  - 'bot' (IA) o 'user' (visitante)
 * @param {string} text  - Texto del mensaje (acepta markdown básico)
 */
function appendMessage(role, text) {
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = `chat-msg ${role}`;

  const label = role === 'bot' ? 'AI' : 'TÚ';

  // Convertir markdown básico a HTML antes de renderizar
  const html = text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // **negrita**
    .replace(/\*(.*?)\*/g, '<em>$1</em>')             // *cursiva*
    .replace(/\n/g, '<br>');                           // saltos de línea

  div.innerHTML = `<span class="msg-label">${label}</span><div class="msg-bubble">${html}</div>`;
  container.appendChild(div);

  // Desplazar el scroll al último mensaje automáticamente
  container.scrollTop = container.scrollHeight;
}

/**
 * showTyping — Muestra el indicador de tres puntos mientras
 * la IA está procesando la respuesta.
 */
function showTyping() {
  const container = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'chat-msg bot';
  div.id = 'typingIndicator'; // id para poder eliminarlo después
  div.innerHTML = `<span class="msg-label">AI</span><div class="msg-bubble typing-dots"><span></span><span></span><span></span></div>`;
  container.appendChild(div);
  container.scrollTop = container.scrollHeight;
}

/**
 * removeTyping — Elimina el indicador de escritura del DOM.
 */
function removeTyping() {
  const el = document.getElementById('typingIndicator');
  if (el) el.remove();
}

/**
 * sendMessage — Lee el input, lo muestra en el chat y envía
 * la petición a la API de Anthropic (Claude Haiku).
 * El historial de conversación se mantiene en memoria para
 * dar contexto a la IA en mensajes sucesivos.
 */
async function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return; // ignorar envíos vacíos

  input.value = '';
  appendMessage('user', text);
  conversationHistory.push({ role: 'user', content: text });
  showTyping();

  try {
    // Llamada directa al navegador usando el header especial de Anthropic
    // NOTA: la API key queda expuesta en el cliente; solo usar en entornos de prueba
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': CONFIG.ANTHROPIC_API_KEY,           // cargada desde config.js
        'anthropic-version': '2023-06-01',
        'anthropic-dangerous-direct-browser-access': 'true' // permite llamadas desde el browser
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001', // modelo rápido y económico
        max_tokens: 512,                    // respuestas cortas para un chat de CV
        system: CV_CONTEXT,                 // instrucciones + datos del CV
        messages: conversationHistory       // historial completo para contexto
      })
    });

    const data = await response.json();

    // Si el servidor devuelve un código de error, lanzar excepción con el mensaje
    if (!response.ok) {
      throw new Error(data?.error?.message || `Error ${response.status}`);
    }

    // Extraer el texto de la respuesta de la IA
    const reply = data?.content?.[0]?.text || 'No pude obtener respuesta.';
    removeTyping();
    appendMessage('bot', reply);

    // Agregar la respuesta al historial para que la próxima petición tenga contexto
    conversationHistory.push({ role: 'assistant', content: reply });

  } catch (err) {
    // Mostrar el error como mensaje del bot si algo falla
    removeTyping();
    appendMessage('bot', `Error: ${err.message}`);
  }
}

/**
 * sendSuggestion — Rellena el input con el texto del botón
 * de sugerencia presionado y envía el mensaje inmediatamente.
 * @param {HTMLElement} btn - El botón que fue clickeado
 */
function sendSuggestion(btn) {
  document.getElementById('chatInput').value = btn.textContent;
  sendMessage();
}
