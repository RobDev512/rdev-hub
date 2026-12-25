/**
 * =========================================================================
 * IATLAS v1.2 · MAPA DE INTERCONEXIONES 2D (ANILLOS) Y 3D (ESFERA FIBONACCI)
 * - Conserva las 25 IAs independientes (Muse y Meta AI estrictamente separados)
 *   sincronizadas con los IDs reales de data.js (github-copilot, ms-copilot, meta-ai)
 * - Rotación libre 360° X/Y/Z (Shift o clic derecho para eje Z), auto-giro y zoom
 * - Logos reales precargados en Canvas (favicons + SVGs de Muse, GitHub Copilot y MS Copilot)
 * - Capa opcional "tools" (🧰 Herramientas, desactivada por defecto) que agrega
 *   las 10 herramientas de window.IATLAS_TOOLS.AI_TOOLS en órbita exterior dorada (#fbbf24)
 * - Inspector de Red sincronizado en vivo con iatlas:updated + botones a ficha o herramienta
 * =========================================================================
 */
(function () {
  'use strict';

  function initInterconnectionMap() {
    const canvas = document.getElementById('im-canvas');
    const stage = document.getElementById('im-stage');
    const inspector = document.getElementById('im-inspector');
    if (!canvas || !stage || !inspector) return;
    const ctx = canvas.getContext('2d');

    function escapeHtml(value) {
      return String(value == null ? '' : value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    }

    const TYPE_META = {
      multimodel: { label: 'Multi-modelo',   color: '#38bdf8', bg: 'rgba(56,189,248,0.16)' },
      ecosystem:  { label: 'Ecosistema',     color: '#c084fc', bg: 'rgba(192,132,252,0.18)' },
      workflow:   { label: 'Flujo / MCP',    color: '#fb923c', bg: 'rgba(251,146,60,0.18)' },
      tools:      { label: 'Herramienta IA', color: '#fbbf24', bg: 'rgba(251,191,36,0.18)' }
    };

    // Las 25 plataformas independientes de IAtlas sincronizadas 1:1 con data.js
    const AI_NODES = [
      // Anillo 0: Motores principales
      { id: 'claude',         name: 'Claude',            cat: 'Asistente',     color: '#f59e0b', ring: 0, isTool: false },
      { id: 'chatgpt',        name: 'ChatGPT',           cat: 'Asistente',     color: '#10b981', ring: 0, isTool: false },
      { id: 'gemini',         name: 'Gemini',            cat: 'Asistente',     color: '#3b82f6', ring: 0, isTool: false },
      { id: 'deepseek',       name: 'DeepSeek',          cat: 'Asistente',     color: '#60a5fa', ring: 0, isTool: false },
      { id: 'grok',           name: 'Grok',              cat: 'Asistente',     color: '#e2e8f0', ring: 0, isTool: false },
      { id: 'qwen',           name: 'Qwen',              cat: 'Asistente',     color: '#818cf8', ring: 0, isTool: false },
      // Anillo 1: Hubs, código, investigación y asistentes adicionales (Muse y Meta AI separados)
      { id: 'cursor',         name: 'Cursor',            cat: 'Programación',  color: '#22d3ee', ring: 1, isTool: false },
      { id: 'github-copilot', name: 'GitHub Copilot',    cat: 'Programación',  color: '#38bdf8', ring: 1, isTool: false },
      { id: 'ms-copilot',     name: 'Microsoft Copilot', cat: 'Asistente',     color: '#0ea5e9', ring: 1, isTool: false },
      { id: 'perplexity',     name: 'Perplexity',        cat: 'Investigación', color: '#2dd4bf', ring: 1, isTool: false },
      { id: 'notebooklm',     name: 'Gemini Notebook',   cat: 'Investigación', color: '#6366f1', ring: 1, isTool: false },
      { id: 'muse',           name: 'Muse',              cat: 'Asistente',     color: '#0070ff', ring: 1, isTool: false },
      { id: 'meta-ai',        name: 'Meta AI',           cat: 'Asistente',     color: '#38bdf8', ring: 1, isTool: false },
      { id: 'kimi',           name: 'Kimi',              cat: 'Asistente',     color: '#a78bfa', ring: 1, isTool: false },
      { id: 'lechat',         name: 'Mistral Vibe',      cat: 'Asistente',     color: '#fb923c', ring: 1, isTool: false },
      // Anillo 2: Imagen, video, audio y 3D/Blender
      { id: 'midjourney',     name: 'Midjourney',        cat: 'Imágenes',      color: '#ec4899', ring: 2, isTool: false },
      { id: 'ideogram',       name: 'Ideogram',          cat: 'Imágenes',      color: '#f472b6', ring: 2, isTool: false },
      { id: 'kling',          name: 'Kling AI',          cat: 'Video y Audio', color: '#a855f7', ring: 2, isTool: false },
      { id: 'runway',         name: 'Runway',            cat: 'Video y Audio', color: '#c084fc', ring: 2, isTool: false },
      { id: 'elevenlabs',     name: 'ElevenLabs',        cat: 'Video y Audio', color: '#e879f9', ring: 2, isTool: false },
      { id: 'suno',           name: 'Suno',              cat: 'Video y Audio', color: '#fb7185', ring: 2, isTool: false },
      { id: 'meshy',          name: 'Meshy',             cat: '3D y Blender',  color: '#f97316', ring: 2, isTool: false },
      { id: 'hyper3d',        name: 'Hyper3D (Rodin)',   cat: '3D y Blender',  color: '#fb923c', ring: 2, isTool: false },
      { id: 'tripo',          name: 'Tripo AI',          cat: '3D y Blender',  color: '#fdba74', ring: 2, isTool: false },
      { id: 'hunyuan3d',      name: 'Hunyuan3D',         cat: '3D y Blender',  color: '#f59e0b', ring: 2, isTool: false }
    ];

    // Capa opcional: las 10 herramientas potenciadas por IA en anillo/órbita exterior dorada (#fbbf24)
    const rawTools = (window.IATLAS_TOOLS && Array.isArray(window.IATLAS_TOOLS.AI_TOOLS))
      ? window.IATLAS_TOOLS.AI_TOOLS
      : [];

    const TOOL_NODES = rawTools.map(function (t) {
      return {
        id: t.id,
        name: t.name,
        cat: t.typeLabel || t.category || 'Herramienta',
        emoji: t.emoji || '🧰',
        domain: t.domain || '',
        connection: t.connection || '',
        aiLinks: Array.isArray(t.aiLinks) ? t.aiLinks : [],
        color: '#fbbf24',
        ring: 3,
        isTool: true
      };
    });

    const ALL_NODES = AI_NODES.concat(TOOL_NODES);
    const nodeById = {};
    ALL_NODES.forEach(function (n) {
      nodeById[n.id] = n;
    });

    // Conexiones reales entre las 25 plataformas de IA
    const BASE_LINKS = [
      // Multi-modelo (integración directa)
      { a: 'cursor',         b: 'claude',         type: 'multimodel', desc: 'Permite elegir modelos Claude directamente dentro del editor y agentes de Cursor.' },
      { a: 'cursor',         b: 'chatgpt',        type: 'multimodel', desc: 'Integra modelos GPT de OpenAI para autocompletado, chat y edición multi-archivo.' },
      { a: 'cursor',         b: 'gemini',         type: 'multimodel', desc: 'Usa modelos Gemini dentro de Cursor para contexto largo en repositorios grandes.' },
      { a: 'cursor',         b: 'grok',           type: 'multimodel', desc: 'Disponible como motor seleccionable dentro de Cursor para tareas rápidas de código.' },
      { a: 'cursor',         b: 'deepseek',       type: 'multimodel', desc: 'Compatible en Cursor para razonamiento y código a muy bajo costo.' },
      { a: 'cursor',         b: 'qwen',           type: 'multimodel', desc: 'Conectable en Cursor vía API para flujos con modelos Qwen.' },
      { a: 'cursor',         b: 'kimi',           type: 'multimodel', desc: 'Conectable en Cursor vía API compatible con OpenAI/OpenRouter.' },
      { a: 'cursor',         b: 'lechat',         type: 'multimodel', desc: 'Modelos Mistral disponibles como motor externo dentro de editores de código.' },
      { a: 'github-copilot', b: 'claude',         type: 'multimodel', desc: 'GitHub Copilot permite cambiar de motor a modelos Claude en chat y agentes.' },
      { a: 'github-copilot', b: 'chatgpt',        type: 'multimodel', desc: 'Integra modelos GPT de OpenAI de forma nativa en GitHub Copilot.' },
      { a: 'github-copilot', b: 'gemini',         type: 'multimodel', desc: 'Soporta modelos Gemini en el selector multi-modelo de GitHub Copilot.' },
      { a: 'ms-copilot',     b: 'chatgpt',        type: 'multimodel', desc: 'Combina modelos MAI propios con modelos GPT dentro del asistente de Microsoft.' },
      { a: 'ms-copilot',     b: 'claude',         type: 'multimodel', desc: 'Microsoft Copilot integra modelos Claude en flujos avanzados de razonamiento y Office.' },
      { a: 'perplexity',     b: 'claude',         type: 'multimodel', desc: 'Perplexity Pro permite elegir modelos Claude como motor de síntesis de búsquedas.' },
      { a: 'perplexity',     b: 'chatgpt',        type: 'multimodel', desc: 'Permite alternar a modelos GPT dentro de Perplexity con búsqueda web en vivo.' },
      { a: 'perplexity',     b: 'gemini',         type: 'multimodel', desc: 'Ofrece modelos Gemini para responder consultas fundamentadas en la web.' },
      { a: 'perplexity',     b: 'grok',           type: 'multimodel', desc: 'Incluye Grok entre sus modelos seleccionables para respuestas rápidas.' },
      { a: 'perplexity',     b: 'deepseek',       type: 'multimodel', desc: 'Integra razonamiento DeepSeek alojado para investigación profunda.' },

      // Mismo ecosistema
      { a: 'gemini',         b: 'notebooklm',     type: 'ecosystem',  desc: 'Ambos son de Google: puedes importar cuadernos y compartir fuentes con tu cuenta Google.' },
      { a: 'muse',           b: 'meta-ai',        type: 'ecosystem',  desc: 'Comparten el ecosistema de Meta pero son independientes: Muse corre agentes frontera y Meta AI el chat rápido.' },
      { a: 'ms-copilot',     b: 'github-copilot', type: 'ecosystem',  desc: 'Ecosistema Microsoft/GitHub con identidad empresarial, modelos MAI y flujo Windows/VS Code.' },

      // Flujos de trabajo / MCP / Pipelines
      { a: 'claude',         b: 'meshy',          type: 'workflow',   desc: 'Conexión vía MCP oficial de Meshy + scripts Python para importar y editar mallas en Blender.' },
      { a: 'claude',         b: 'tripo',          type: 'workflow',   desc: 'Orquestación de prompts, API/MCP y automatización de limpieza de mallas en Blender.' },
      { a: 'claude',         b: 'hyper3d',        type: 'workflow',   desc: 'Redacción de scripts de Blender y rigging para complementar assets generados en Rodin.' },
      { a: 'chatgpt',        b: 'meshy',          type: 'workflow',   desc: 'Generación de conceptos, descripciones 3D detalladas y scripts de Blender.' },
      { a: 'github-copilot', b: 'meshy',          type: 'workflow',   desc: 'Programación de add-ons Python en VS Code para traer modelos .glb/.fbx directo a Blender.' },
      { a: 'midjourney',     b: 'kling',          type: 'workflow',   desc: 'Flujo clásico de cine IA: creas fotogramas clave en Midjourney y los animas en 4K con Kling.' },
      { a: 'midjourney',     b: 'runway',         type: 'workflow',   desc: 'Arte conceptual e imágenes base de Midjourney convertidas en planos de video con Runway.' },
      { a: 'ideogram',       b: 'kling',          type: 'workflow',   desc: 'Gráficos con tipografía exacta diseñados en Ideogram y animados en video con Kling.' },
      { a: 'ideogram',       b: 'runway',         type: 'workflow',   desc: 'Carteles y diseños con texto limpio llevados a motion graphics en Runway.' },
      { a: 'midjourney',     b: 'meshy',          type: 'workflow',   desc: 'Vistas de personaje/objeto generadas en 2D y convertidas a malla 3D con texturas PBR.' },
      { a: 'midjourney',     b: 'hyper3d',        type: 'workflow',   desc: 'Concept art de alta calidad transformado en geometría 3D limpia en Rodin.' },
      { a: 'midjourney',     b: 'tripo',          type: 'workflow',   desc: 'Imagen de referencia convertida en prototipo 3D en segundos.' },
      { a: 'midjourney',     b: 'hunyuan3d',      type: 'workflow',   desc: 'Concepto 2D convertido a modelo 3D usando Hunyuan3D web o local.' },
      { a: 'ideogram',       b: 'tripo',          type: 'workflow',   desc: 'Logos y objetos estilizados convertidos a piezas 3D exportables a Blender.' },
      { a: 'qwen',           b: 'hunyuan3d',      type: 'workflow',   desc: 'Flujo 100% open-weight: prompts/automatización con Qwen + generación 3D local en Hunyuan3D.' },
      { a: 'claude',         b: 'elevenlabs',     type: 'workflow',   desc: 'Guiones con ritmo y pausas escritos en Claude para narración realista en ElevenLabs.' },
      { a: 'gemini',         b: 'elevenlabs',     type: 'workflow',   desc: 'Resúmenes largos y guiones de podcast pasados a voces y doblaje en ElevenLabs.' },
      { a: 'chatgpt',        b: 'suno',           type: 'workflow',   desc: 'Composición de letras con etiquetas de estructura y estilo musical listas para Suno.' },
      { a: 'kling',          b: 'elevenlabs',     type: 'workflow',   desc: 'Video generado en Kling combinado con voces y efectos SFX de ElevenLabs.' },
      { a: 'kling',          b: 'suno',           type: 'workflow',   desc: 'Videoclips y cortos en Kling musicalizados con pistas originales de Suno.' },
      { a: 'runway',         b: 'elevenlabs',     type: 'workflow',   desc: 'Escenas de Runway sonorizadas con doblaje y efectos de sonido de ElevenLabs.' },
      { a: 'runway',         b: 'suno',           type: 'workflow',   desc: 'Bandas sonoras de Suno montadas sobre secuencias generadas en Runway.' },
      { a: 'perplexity',     b: 'notebooklm',     type: 'workflow',   desc: 'Fuentes descubiertas en Perplexity importadas a Gemini Notebook para estudio profundo.' },
      { a: 'notebooklm',     b: 'claude',         type: 'workflow',   desc: 'Síntesis y citas extraídas de tus documentos llevadas a redacción técnica en Claude.' }
    ];

    // Conexiones dinámicas de la capa opcional Herramientas (aiLinks)
    const TOOL_LINKS = [];
    TOOL_NODES.forEach(function (tool) {
      tool.aiLinks.forEach(function (aiId) {
        const aiNode = nodeById[aiId];
        if (!aiNode) return;
        TOOL_LINKS.push({
          a: tool.id,
          b: aiId,
          type: 'tools',
          desc: tool.connection
            ? tool.name + ' se potencia con ' + aiNode.name + ' (' + tool.connection + ').'
            : tool.name + ' integra o consume flujos de ' + aiNode.name + '.'
        });
      });
    });

    const LINKS = BASE_LINKS.concat(TOOL_LINKS);

    // Precalcular ángulos 2D por anillo y coordenadas 3D en esfera Fibonacci
    const rings = [[], [], [], []];
    ALL_NODES.forEach(function (n) {
      rings[n.ring].push(n);
    });
    const ringRadiiBase = [0.26, 0.56, 0.86];
    const ringRadiiWithTools = [0.20, 0.43, 0.68, 0.94];
    const ringOffset = [-Math.PI / 2, -Math.PI / 2 + 0.35, -Math.PI / 2 + 0.16, -Math.PI / 2 + 0.28];

    rings.forEach(function (group, rIdx) {
      group.forEach(function (node, i) {
        const ang = ringOffset[rIdx] + (i / Math.max(1, group.length)) * Math.PI * 2;
        node.cos2d = Math.cos(ang);
        node.sin2d = Math.sin(ang);
      });
    });

    const goldenAngle = Math.PI * (3 - Math.sqrt(5));
    AI_NODES.forEach(function (node, i) {
      const y = 1 - (i / Math.max(1, AI_NODES.length - 1)) * 2;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * i;
      node.ux3d = Math.cos(theta) * radiusAtY;
      node.uy3d = y;
      node.uz3d = Math.sin(theta) * radiusAtY;
    });

    TOOL_NODES.forEach(function (node, i) {
      const y = (1 - ((i + 0.5) / Math.max(1, TOOL_NODES.length)) * 2) * 0.82;
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = goldenAngle * (i + 7);
      node.ux3d = Math.cos(theta) * radiusAtY;
      node.uy3d = y;
      node.uz3d = Math.sin(theta) * radiusAtY;
    });

    // Logos reales precargados en Canvas (favicons + SVGs exactos para Muse, GitHub Copilot y MS Copilot)
    const LOGO_DOMAINS = {
      'claude': 'claude.ai',
      'chatgpt': 'chatgpt.com',
      'gemini': 'gemini.google.com',
      'deepseek': 'deepseek.com',
      'grok': 'grok.com',
      'qwen': 'chat.qwen.ai',
      'cursor': 'cursor.com',
      'ms-copilot': 'copilot.microsoft.com',
      'perplexity': 'perplexity.ai',
      'notebooklm': 'notebooklm.google.com',
      'meta-ai': 'meta.ai',
      'kimi': 'kimi.com',
      'lechat': 'mistral.ai',
      'midjourney': 'midjourney.com',
      'ideogram': 'ideogram.ai',
      'kling': 'klingai.com',
      'runway': 'runwayml.com',
      'elevenlabs': 'elevenlabs.io',
      'suno': 'suno.com',
      'meshy': 'meshy.ai',
      'hyper3d': 'hyper3d.ai',
      'tripo': 'tripo3d.ai',
      'hunyuan3d': '3d.hunyuan.tencent.com'
    };

    TOOL_NODES.forEach(function (t) {
      if (t.domain) LOGO_DOMAINS[t.id] = t.domain;
    });

    const CUSTOM_SVG_LOGOS = {
      'muse':
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
          '<defs><linearGradient id="mg" x1="0" y1="0" x2="1" y2="1">' +
            '<stop offset="0%" stop-color="#0052E0"/><stop offset="55%" stop-color="#0070FF"/><stop offset="100%" stop-color="#1D8CFF"/>' +
          '</linearGradient></defs>' +
          '<rect width="100" height="100" rx="50" fill="#ffffff"/>' +
          '<path d="M 15 47 C 22 33, 30 21, 34 21 C 38 21, 29 75, 34 75 C 39 75, 52 24, 57 24 C 61 24, 53 75, 57 75 C 62 75, 71 31, 75 31 C 79 31, 72 75, 76 75 C 80 75, 86 60, 90 52" ' +
            'fill="none" stroke="url(#mg)" stroke-width="11.5" stroke-linecap="round" stroke-linejoin="round"/>' +
        '</svg>',
      'github-copilot':
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">' +
          '<rect width="24" height="24" rx="12" fill="#ffffff"/>' +
          '<path fill="#1f2328" d="M9.75 14a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 .75-.75Zm4.5 0a.75.75 0 0 1 .75.75v2.5a.75.75 0 0 1-1.5 0v-2.5a.75.75 0 0 1 .75-.75Z"/>' +
          '<path fill="#1f2328" d="M23.922 16.992c-.861 1.495-5.859 5.023-11.922 5.023-6.063 0-11.061-3.528-11.922-5.023A.641.641 0 0 1 0 16.736v-2.869a.841.841 0 0 1 .053-.22c.372-.935 1.347-2.292 2.605-2.656.167-.429.414-1.055.644-1.517a10.195 10.195 0 0 1-.052-1.086c0-1.331.282-2.499 1.132-3.368.397-.406.89-.717 1.474-.952 1.399-1.136 3.392-2.093 6.122-2.093 2.731 0 4.767.957 6.166 2.093.584.235 1.077.546 1.474.952.85.869 1.132 2.037 1.132 3.368 0 .368-.014.733-.052 1.086.23.462.477 1.088.644 1.517 1.258.364 2.233 1.721 2.605 2.656a.832.832 0 0 1 .053.22v2.869a.641.641 0 0 1-.078.256ZM12.172 11h-.344a4.323 4.323 0 0 1-.355.508C10.703 12.455 9.555 13 7.965 13c-1.725 0-2.989-.359-3.782-1.259a2.005 2.005 0 0 1-.085-.104L4 11.741v6.585c1.435.779 4.514 2.179 8 2.179 3.486 0 6.565-1.4 8-2.179v-6.585l-.098-.104s-.033.045-.085.104c-.793.9-2.057 1.259-3.782 1.259-1.59 0-2.738-.545-3.508-1.492a4.323 4.323 0 0 1-.355-.508h-.016.016Zm.641-2.935c.136 1.057.403 1.913.878 2.497.442.544 1.134.938 2.344.938 1.573 0 2.292-.337 2.657-.751.384-.435.558-1.15.558-2.361 0-1.14-.243-1.847-.705-2.319-.477-.488-1.319-.862-2.824-1.025-1.487-.161-2.192.138-2.533.529-.269.307-.437.808-.438 1.578v.021c0 .265.021.562.063.893Zm-1.626 0c.042-.331.063-.628.063-.894v-.02c-.001-.77-.169-1.271-.438-1.578-.341-.391-1.046-.69-2.533-.529-1.505.163-2.347.537-2.824 1.025-.462.472-.705 1.179-.705 2.319 0 1.211.175 1.926.558 2.361.365.414 1.084.751 2.657.751 1.21 0 1.902-.394 2.344-.938.475-.584.742-1.44.878-2.497Z"/>' +
        '</svg>'
    };

    const MS_COPILOT_FALLBACK_SVG =
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">' +
        '<defs>' +
          '<linearGradient id="mc1" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#0078D4"/><stop offset="100%" stop-color="#00C6FF"/></linearGradient>' +
          '<linearGradient id="mc2" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="#FF5E9C"/><stop offset="100%" stop-color="#FF9A3C"/></linearGradient>' +
          '<linearGradient id="mc3" x1="0%" y1="100%" x2="100%" y2="0%"><stop offset="0%" stop-color="#22C55E"/><stop offset="100%" stop-color="#38BDF8"/></linearGradient>' +
        '</defs>' +
        '<rect width="100" height="100" rx="50" fill="#ffffff"/>' +
        '<path d="M 24 68 C 14 50, 22 24, 46 22 C 62 20, 68 34, 56 46 C 46 56, 36 74, 24 68 Z" fill="url(#mc1)"/>' +
        '<path d="M 76 32 C 86 50, 78 76, 54 78 C 38 80, 32 66, 44 54 C 54 44, 64 26, 76 32 Z" fill="url(#mc2)"/>' +
        '<path d="M 38 28 C 52 18, 72 22, 76 36 C 64 38, 52 44, 44 52 C 34 44, 30 34, 38 28 Z" fill="url(#mc3)" opacity="0.92"/>' +
      '</svg>';

    const logoCache = {};
    ALL_NODES.forEach(function (n) {
      const img = new Image();
      const entry = { img: img, ready: false };
      logoCache[n.id] = entry;

      if (CUSTOM_SVG_LOGOS[n.id]) {
        img.onload = function () { entry.ready = true; };
        img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(CUSTOM_SVG_LOGOS[n.id]);
      } else if (LOGO_DOMAINS[n.id]) {
        const applyMsFallback = function () {
          if (n.id !== 'ms-copilot') return;
          const fb = new Image();
          fb.onload = function () { entry.img = fb; entry.ready = true; };
          fb.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(MS_COPILOT_FALLBACK_SVG);
        };
        img.onload = function () {
          if (img.naturalWidth > 16) entry.ready = true;
          else applyMsFallback();
        };
        img.onerror = applyMsFallback;
        img.src = 'https://www.google.com/s2/favicons?domain=' + encodeURIComponent(LOGO_DOMAINS[n.id]) + '&sz=128';
      }
    });

    // Álgebra matricial 3x3 para rotación libre 360° sin bloqueo de cardán (gimbal lock)
    function mul3(A, B) {
      return [
        A[0] * B[0] + A[1] * B[3] + A[2] * B[6], A[0] * B[1] + A[1] * B[4] + A[2] * B[7], A[0] * B[2] + A[1] * B[5] + A[2] * B[8],
        A[3] * B[0] + A[4] * B[3] + A[5] * B[6], A[3] * B[1] + A[4] * B[4] + A[5] * B[7], A[3] * B[2] + A[4] * B[5] + A[5] * B[8],
        A[6] * B[0] + A[7] * B[3] + A[8] * B[6], A[6] * B[1] + A[7] * B[4] + A[8] * B[7], A[6] * B[2] + A[7] * B[5] + A[8] * B[8]
      ];
    }

    function rotateMat(m, axis, a) {
      const c = Math.cos(a);
      const s = Math.sin(a);
      const r = axis === 'y' ? [ c, 0, s,  0, 1, 0, -s, 0, c ]
              : axis === 'x' ? [ 1, 0, 0,  0, c, s,  0,-s, c ]
              :                [ c,-s, 0,  s, c, 0,  0, 0, 1 ]; // eje Z (roll)
      return mul3(r, m);
    }

    function createInitialMat() {
      let m = [1, 0, 0, 0, 1, 0, 0, 0, 1];
      m = rotateMat(m, 'y', 0.45);
      m = rotateMat(m, 'x', 0.32);
      return m;
    }

    const state = {
      mode: '2d', // '2d' | '3d'
      activeTypes: { multimodel: true, ecosystem: true, workflow: true, tools: false },
      selectedId: null,
      hoverId: null,
      zoom: 1,
      panX: 0,
      panY: 0,
      mat: createInitialMat(),
      dragButton: 0,
      autoRotate: true,
      dragging: false,
      lastX: 0,
      lastY: 0,
      dragDist: 0,
      width: 600,
      height: 440,
      projected: []
    };

    function getActiveNodes() {
      return state.activeTypes.tools ? ALL_NODES : AI_NODES;
    }

    function getVisibleLinks() {
      return LINKS.filter(function (l) {
        return Boolean(state.activeTypes[l.type]);
      });
    }

    function getNodeLinks(id) {
      return getVisibleLinks().filter(function (l) {
        return l.a === id || l.b === id;
      });
    }

    function getLivePlatform(id) {
      const list = (window.IATLAS_API && typeof window.IATLAS_API.getPlatforms === 'function')
        ? window.IATLAS_API.getPlatforms()
        : (window.IATLAS_DATA && Array.isArray(window.IATLAS_DATA.DEFAULT_PLATFORMS) ? window.IATLAS_DATA.DEFAULT_PLATFORMS : []);
      for (let i = 0; i < list.length; i++) {
        if (list[i].id === id) return list[i];
      }
      return null;
    }

    function drawRoundRect(x, y, w, h, r) {
      ctx.beginPath();
      if (typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, r);
      } else {
        const rr = Math.min(r, w / 2, h / 2);
        ctx.moveTo(x + rr, y);
        ctx.arcTo(x + w, y, x + w, y + h, rr);
        ctx.arcTo(x + w, y + h, x, y + h, rr);
        ctx.arcTo(x, y + h, x, y, rr);
        ctx.arcTo(x, y, x + w, y, rr);
        ctx.closePath();
      }
    }

    function resize() {
      const rect = stage.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      state.width = Math.max(280, rect.width);
      state.height = Math.max(300, rect.height);
      canvas.width = Math.round(state.width * dpr);
      canvas.height = Math.round(state.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function projectNodes() {
      const cx = state.width / 2;
      const cy = state.height / 2;
      const baseR = Math.min(state.width, state.height) * 0.43 * state.zoom;
      const activeNodes = getActiveNodes();
      const showTools = state.activeTypes.tools;
      const radii2d = showTools ? ringRadiiWithTools : ringRadiiBase;

      if (state.mode === '2d') {
        state.projected = activeNodes.map(function (n) {
          const rr = radii2d[n.ring] || 0.86;
          const x2d = n.cos2d * rr;
          const y2d = n.sin2d * rr;
          const baseNodeR = showTools ? baseR * 0.072 : baseR * 0.082;
          return {
            node: n,
            sx: cx + state.panX + x2d * baseR,
            sy: cy + state.panY + y2d * baseR,
            scale: 1,
            depth: 0,
            r: Math.max(n.isTool ? 12 : 12.5, Math.min(n.isTool ? 16.5 : 18, baseNodeR))
          };
        });
      } else {
        const m = state.mat;
        const camDist = 3.2;
        const aiShell = showTools ? 0.82 : 1.0;
        const toolShell = 1.08;

        state.projected = activeNodes.map(function (n) {
          const shell = n.isTool ? toolShell : aiShell;
          const px = n.ux3d * shell;
          const py = n.uy3d * shell;
          const pz = n.uz3d * shell;

          const x1 = m[0] * px + m[1] * py + m[2] * pz;
          const y2 = m[3] * px + m[4] * py + m[5] * pz;
          const z2 = m[6] * px + m[7] * py + m[8] * pz;

          const persp = camDist / (camDist - z2);
          return {
            node: n,
            sx: cx + x1 * baseR * 0.86 * persp,
            sy: cy + y2 * baseR * 0.86 * persp,
            scale: persp,
            depth: z2,
            r: Math.max(9.5, (n.isTool ? 14 : 15.2) * persp)
          };
        });
        state.projected.sort(function (a, b) {
          return a.depth - b.depth;
        });
      }
    }

    function draw(now) {
      if (state.mode === '3d' && state.autoRotate && !state.dragging) {
        state.mat = rotateMat(state.mat, 'y', 0.0024);
      }

      ctx.clearRect(0, 0, state.width, state.height);
      projectNodes();

      const cx = state.width / 2;
      const cy = state.height / 2;
      const baseR = Math.min(state.width, state.height) * 0.43 * state.zoom;
      const showTools = state.activeTypes.tools;

      // Guías orbitales (con anillo exterior dorado cuando la capa Herramientas está activa)
      ctx.save();
      if (state.mode === '2d') {
        const radii2d = showTools ? ringRadiiWithTools : ringRadiiBase;
        radii2d.forEach(function (rr, idx) {
          ctx.beginPath();
          if (showTools && idx === 3) {
            ctx.strokeStyle = 'rgba(251, 191, 36, 0.26)';
            ctx.lineWidth = 1.25;
            ctx.setLineDash([5, 5]);
          } else {
            ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
            ctx.lineWidth = 1;
            ctx.setLineDash([]);
          }
          ctx.arc(cx + state.panX, cy + state.panY, baseR * rr, 0, Math.PI * 2);
          ctx.stroke();
        });
      } else {
        const innerOrb = baseR * 0.86 * (showTools ? 0.82 : 1);
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.09)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, innerOrb, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(cx, cy, innerOrb, innerOrb * 0.32, 0, 0, Math.PI * 2);
        ctx.stroke();

        if (showTools) {
          const outerOrb = baseR * 0.86 * 1.08;
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.24)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([6, 5]);
          ctx.beginPath();
          ctx.arc(cx, cy, outerOrb, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      }
      ctx.restore();

      const projById = {};
      state.projected.forEach(function (p) {
        projById[p.node.id] = p;
      });

      const focusId = state.selectedId || state.hoverId;
      const visibleLinks = getVisibleLinks();
      const connectedSet = new Set();

      if (focusId) {
        connectedSet.add(focusId);
        visibleLinks.forEach(function (l) {
          if (l.a === focusId) connectedSet.add(l.b);
          if (l.b === focusId) connectedSet.add(l.a);
        });
      }

      // 1. Dibujar conexiones filtrables + partículas luminosas animadas
      const tPulse = (now * 0.00045) % 1;
      visibleLinks.forEach(function (l, idx) {
        const pa = projById[l.a];
        const pb = projById[l.b];
        if (!pa || !pb) return;

        const isFocusLink = Boolean(focusId && (l.a === focusId || l.b === focusId));
        const depthAlpha = state.mode === '3d'
          ? Math.max(0.18, Math.min(1, ((pa.depth + pb.depth) / 2 + 1.25) / 2.25))
          : 1;

        const alpha = focusId
          ? (isFocusLink ? 0.92 : 0.06)
          : (l.type === 'tools' ? 0.24 : 0.28) * depthAlpha;

        ctx.save();
        ctx.strokeStyle = TYPE_META[l.type].color;
        ctx.globalAlpha = alpha;
        ctx.lineWidth = isFocusLink ? 2.15 : 1.1;
        if (l.type === 'tools' && !isFocusLink) {
          ctx.setLineDash([3.5, 3.5]);
        }

        const mx = (pa.sx + pb.sx) / 2 + (cx - (pa.sx + pb.sx) / 2) * 0.14;
        const my = (pa.sy + pb.sy) / 2 + (cy - (pa.sy + pb.sy) / 2) * 0.14;

        ctx.beginPath();
        ctx.moveTo(pa.sx, pa.sy);
        ctx.quadraticCurveTo(mx, my, pb.sx, pb.sy);
        ctx.stroke();
        ctx.setLineDash([]);

        if (isFocusLink) {
          const pt = (tPulse + idx * 0.17) % 1;
          const inv = 1 - pt;
          const px = inv * inv * pa.sx + 2 * inv * pt * mx + pt * pt * pb.sx;
          const py = inv * inv * pa.sy + 2 * inv * pt * my + pt * pt * pb.sy;
          ctx.globalAlpha = 1;
          ctx.fillStyle = l.type === 'tools' ? '#fde68a' : '#ffffff';
          ctx.beginPath();
          ctx.arc(px, py, 2.7, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      });

      // 2. Dibujar nodos, logos y etiquetas
      state.projected.forEach(function (p) {
        const node = p.node;
        const sx = p.sx;
        const sy = p.sy;
        const r = p.r;
        const depth = p.depth;

        const isSelected = state.selectedId === node.id;
        const isHovered = state.hoverId === node.id;
        const isRelated = !focusId || connectedSet.has(node.id);
        const depthFade = state.mode === '3d' ? Math.max(0.32, Math.min(1, (depth + 1.4) / 2.2)) : 1;
        const nodeAlpha = isRelated ? depthFade : 0.17;

        ctx.save();
        ctx.globalAlpha = nodeAlpha;

        if (isSelected || isHovered) {
          ctx.beginPath();
          ctx.arc(sx, sy, r + 7, 0, Math.PI * 2);
          ctx.fillStyle = node.color;
          ctx.globalAlpha = 0.30;
          ctx.fill();
          ctx.globalAlpha = nodeAlpha;
        }

        const rad = isSelected ? r + 2.5 : r;
        const logo = logoCache[node.id];

        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.fillStyle = (logo && logo.ready) ? '#ffffff' : (node.isTool ? '#1c1507' : '#0b1224');
        ctx.fill();

        if (logo && logo.ready) {
          ctx.save();
          ctx.beginPath();
          ctx.arc(sx, sy, Math.max(1, rad - 1.5), 0, Math.PI * 2);
          ctx.clip();
          const pad = rad * 0.24;
          const size = (rad - pad) * 2;
          try {
            ctx.drawImage(logo.img, sx - size / 2, sy - size / 2, size, size);
          } catch (_) {}
          ctx.restore();
        } else {
          ctx.fillStyle = node.color;
          ctx.font = '800 ' + Math.round(rad * (node.isTool ? 0.96 : 0.9)) + 'px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(node.isTool ? node.emoji : node.name[0], sx, sy + 0.5);
        }

        // Aro exterior (dorado con halo doble sutil si es herramienta)
        ctx.beginPath();
        ctx.arc(sx, sy, rad, 0, Math.PI * 2);
        ctx.lineWidth = isSelected ? 3 : (node.isTool ? 2.4 : 2);
        ctx.strokeStyle = node.color;
        ctx.stroke();

        if (node.isTool) {
          ctx.beginPath();
          ctx.arc(sx, sy, rad + 2.6, 0, Math.PI * 2);
          ctx.lineWidth = 1;
          ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
          ctx.stroke();
        }

        // Etiqueta legible
        const showLabel = state.mode === '2d' || depth > -0.35 || isSelected || isHovered || (focusId && isRelated);
        if (showLabel) {
          const fontSize = Math.round(Math.max(10, Math.min(12.5, 11 * p.scale)));
          ctx.font = (isSelected || isHovered ? '800 ' : '600 ') + fontSize + 'px system-ui, -apple-system, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          const labelText = node.isTool ? ('🧰 ' + node.name) : node.name;
          const tw = ctx.measureText(labelText).width;
          const ly = sy + rad + 5;

          ctx.fillStyle = isSelected
            ? (node.isTool ? 'rgba(217, 119, 6, 0.94)' : 'rgba(14, 165, 233, 0.92)')
            : 'rgba(2, 6, 23, 0.80)';
          drawRoundRect(sx - tw / 2 - 5, ly - 2, tw + 10, fontSize + 5, 6);
          ctx.fill();

          ctx.fillStyle = isSelected ? '#ffffff' : (node.isTool ? '#fde68a' : '#e2e8f0');
          ctx.fillText(labelText, sx, ly);
        }

        ctx.restore();
      });

      requestAnimationFrame(draw);
    }

    function hitTest(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      for (let i = state.projected.length - 1; i >= 0; i--) {
        const p = state.projected[i];
        const hitR = Math.max(18, p.r + 10);
        const dx = x - p.sx;
        const dy = y - p.sy;
        if (dx * dx + dy * dy <= hitR * hitR) return p.node.id;
      }
      return null;
    }

    function renderInspector() {
      if (state.selectedId && !state.activeTypes.tools && nodeById[state.selectedId] && nodeById[state.selectedId].isTool) {
        state.selectedId = null;
      }

      if (!state.selectedId || !nodeById[state.selectedId]) {
        const topHubs = state.activeTypes.tools
          ? ['claude', 'cursor', 'github-copilot', 'tool_blender', 'tool_vscode', 'midjourney', 'meshy', 'gemini']
          : ['cursor', 'claude', 'github-copilot', 'midjourney', 'perplexity', 'meshy', 'gemini'];

        const countLabel = state.activeTypes.tools
          ? AI_NODES.length + ' IAs + ' + TOOL_NODES.length + ' Herramientas'
          : AI_NODES.length + ' IAs';

        inspector.innerHTML =
          '<div class="im-insp-head">' +
            '<div class="im-insp-title">' +
              '<span class="im-insp-badge" style="background:#38bdf8"></span>' +
              '<div>' +
                '<div class="im-insp-name">Inspector de Red</div>' +
                '<div class="im-insp-sub">' + escapeHtml(countLabel) + ' · ' + getVisibleLinks().length + ' conexiones activas</div>' +
              '</div>' +
            '</div>' +
          '</div>' +
          '<p class="im-conn-desc" style="font-size:0.8rem;color:#cbd5e1">' +
            'Toca cualquier nodo en el ' + (state.mode === '2d' ? 'mapa 2D' : 'globo 3D') + ' para iluminar sus integraciones reales, ver su modelo vigente en vivo y abrir su ficha.' +
            (!state.activeTypes.tools ? ' Activa el filtro <strong>🧰 Herramientas</strong> para desplegar la órbita exterior dorada (Blender, VS Code, Antigravity, ComfyUI y más).' : '') +
          '</p>' +
          '<div>' +
            '<div class="im-insp-sub" style="margin-bottom:6px;font-weight:700;color:#94a3b8">Nodos más conectados:</div>' +
            '<div class="im-quick-hubs">' +
              topHubs.filter(function (id) { return Boolean(nodeById[id]); }).map(function (id) {
                const n = nodeById[id];
                const styleExtra = n.isTool ? ' style="border-color:rgba(251,191,36,0.45);background:rgba(245,158,11,0.14);color:#fde68a;"' : '';
                return '<button type="button" class="im-hub-btn" data-jump="' + escapeHtml(id) + '"' + styleExtra + '>' +
                  escapeHtml((n.isTool ? (n.emoji + ' ') : '') + n.name) +
                '</button>';
              }).join('') +
            '</div>' +
          '</div>';
      } else {
        const node = nodeById[state.selectedId];
        const conns = getNodeLinks(node.id);
        const livePlat = !node.isTool ? getLivePlatform(node.id) : null;

        let modelBoxHtml = '';
        let actionBtnHtml = '';

        if (node.isTool) {
          modelBoxHtml =
            '<div class="im-insp-model is-tool">' +
              '<strong>🔌 Integración:</strong> ' + escapeHtml(node.connection || 'Conecta con tus IAs favoritas') +
            '</div>';
          actionBtnHtml =
            '<div class="im-insp-actions">' +
              '<button type="button" class="im-action-btn is-tool" data-action-tool="' + escapeHtml(node.id) + '">🧰 Ver tarjeta de herramienta ↓</button>' +
            '</div>';
        } else {
          const modelLabel = livePlat && livePlat.model ? livePlat.model : 'Modelo activo';
          const liveDot = livePlat && livePlat.liveSynced ? '🟢 ' : '';
          const dateExtra = livePlat && livePlat.releaseDate ? ' · ' + escapeHtml(livePlat.releaseDate) : '';
          modelBoxHtml =
            '<div class="im-insp-model">' +
              '<strong>Modelo vigente:</strong> ' + liveDot + '<span style="color:#ffffff;font-weight:700;">' + escapeHtml(modelLabel) + '</span>' + dateExtra +
            '</div>';
          actionBtnHtml =
            '<div class="im-insp-actions">' +
              '<button type="button" class="im-action-btn" data-action-detail="' + escapeHtml(node.id) + '">📄 Abrir ficha detallada</button>' +
            '</div>';
        }

        inspector.innerHTML =
          '<div class="im-insp-head">' +
            '<div class="im-insp-title">' +
              '<span class="im-insp-badge" style="background:' + escapeHtml(node.color) + '"></span>' +
              '<div>' +
                '<div class="im-insp-name">' + escapeHtml((node.isTool ? (node.emoji + ' ') : '') + node.name) + '</div>' +
                '<div class="im-insp-sub">' + escapeHtml(node.cat) + ' · ' + conns.length + ' ' + (conns.length === 1 ? 'conexión' : 'conexiones') + '</div>' +
              '</div>' +
            '</div>' +
            '<button type="button" class="im-clear-btn" id="im-clear-sel">Ver todas</button>' +
          '</div>' +
          modelBoxHtml +
          actionBtnHtml +
          '<div class="im-conn-list">' +
            (conns.length ? conns.map(function (c) {
              const peerId = c.a === node.id ? c.b : c.a;
              const peer = nodeById[peerId];
              if (!peer) return '';
              const meta = TYPE_META[c.type] || TYPE_META.workflow;
              const peerLive = !peer.isTool ? getLivePlatform(peer.id) : null;
              const peerSub = peerLive && peerLive.model ? ' · ' + peerLive.model : '';
              return (
                '<button type="button" class="im-conn-item" data-jump="' + escapeHtml(peer.id) + '">' +
                  '<div class="im-conn-top">' +
                    '<span class="im-conn-peer">↔ ' + escapeHtml((peer.isTool ? (peer.emoji + ' ') : '') + peer.name) + '</span>' +
                    '<span class="im-conn-tag" style="color:' + meta.color + ';background:' + meta.bg + '">' + escapeHtml(meta.label) + '</span>' +
                  '</div>' +
                  (peerSub ? '<div style="font-size:0.70rem;color:#7dd3fc;margin-bottom:3px;font-weight:700;">' + escapeHtml(peerSub.slice(3)) + '</div>' : '') +
                  '<p class="im-conn-desc">' + escapeHtml(c.desc) + '</p>' +
                '</button>'
              );
            }).join('') : '<p class="im-conn-desc">No hay conexiones visibles con los filtros actuales.</p>') +
          '</div>';

        const clearBtn = document.getElementById('im-clear-sel');
        if (clearBtn) {
          clearBtn.addEventListener('click', function () {
            state.selectedId = null;
            renderInspector();
          });
        }
      }

      inspector.querySelectorAll('[data-jump]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.selectedId = btn.dataset.jump;
          renderInspector();
        });
      });

      const detailBtn = inspector.querySelector('[data-action-detail]');
      if (detailBtn) {
        detailBtn.addEventListener('click', function () {
          if (window.IATLAS_API && typeof window.IATLAS_API.openDetail === 'function') {
            window.IATLAS_API.openDetail(detailBtn.dataset.actionDetail);
          }
        });
      }

      const toolBtn = inspector.querySelector('[data-action-tool]');
      if (toolBtn) {
        toolBtn.addEventListener('click', function () {
          if (window.IATLAS_API && typeof window.IATLAS_API.jumpToTool === 'function') {
            window.IATLAS_API.jumpToTool(toolBtn.dataset.actionTool);
          }
        });
      }
    }

    // Sincronización reactiva cuando Auto-Sync hidrata modelos en vivo
    window.addEventListener('iatlas:updated', function () {
      renderInspector();
    });

    // Interacción táctil y ratón sobre el Canvas
    canvas.addEventListener('contextmenu', function (e) {
      e.preventDefault();
    });

    canvas.addEventListener('pointerdown', function (e) {
      try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
      state.dragging = true;
      state.dragButton = e.button;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.dragDist = 0;
    });

    canvas.addEventListener('pointermove', function (e) {
      if (state.dragging) {
        const dx = e.clientX - state.lastX;
        const dy = e.clientY - state.lastY;
        state.lastX = e.clientX;
        state.lastY = e.clientY;
        state.dragDist += Math.hypot(dx, dy);

        if (state.mode === '3d') {
          if (e.shiftKey || state.dragButton === 2) {
            state.mat = rotateMat(state.mat, 'z', dx * 0.0075);
          } else {
            state.mat = rotateMat(state.mat, 'y', dx * 0.0075);
            state.mat = rotateMat(state.mat, 'x', dy * 0.0075);
          }
        } else {
          state.panX += dx;
          state.panY += dy;
        }
      } else if (e.pointerType === 'mouse') {
        const hit = hitTest(e.clientX, e.clientY);
        state.hoverId = hit;
        canvas.style.cursor = hit ? 'pointer' : 'grab';
      }
    });

    canvas.addEventListener('pointerup', function (e) {
      if (!state.dragging) return;
      state.dragging = false;
      if (state.dragDist < 7) {
        const hit = hitTest(e.clientX, e.clientY);
        state.selectedId = hit === state.selectedId ? null : hit;
        renderInspector();
      }
    });

    canvas.addEventListener('pointercancel', function () {
      state.dragging = false;
    });

    canvas.addEventListener('pointerleave', function () {
      state.hoverId = null;
    });

    canvas.addEventListener('wheel', function (e) {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.12 : -0.12;
      state.zoom = Math.max(0.65, Math.min(2.1, +(state.zoom + delta).toFixed(2)));
    }, { passive: false });

    // Controles 2D / 3D, auto-giro, zoom y filtros de capas
    const btn2d = document.getElementById('im-btn-2d');
    const btn3d = document.getElementById('im-btn-3d');
    const autoBtn = document.getElementById('im-autorot-btn');
    const zoomInBtn = document.getElementById('im-zoom-in');
    const zoomOutBtn = document.getElementById('im-zoom-out');
    const resetBtn = document.getElementById('im-reset-btn');
    const hint = document.getElementById('im-hint');

    function setMode(mode) {
      state.mode = mode;
      state.zoom = 1;
      state.panX = 0;
      state.panY = 0;
      if (btn2d) btn2d.classList.toggle('active', mode === '2d');
      if (btn3d) btn3d.classList.toggle('active', mode === '3d');
      if (autoBtn) autoBtn.style.display = mode === '3d' ? 'inline-block' : 'none';
      if (hint) {
        hint.textContent = mode === '2d'
          ? 'Toca un nodo para ver sus conexiones · Arrastra para mover'
          : 'Arrastra para girar 360° · Clic derecho o Shift: eje Z · Rueda: zoom';
      }
      renderInspector();
    }

    if (btn2d) btn2d.addEventListener('click', function () { setMode('2d'); });
    if (btn3d) btn3d.addEventListener('click', function () { setMode('3d'); });

    if (autoBtn) {
      autoBtn.addEventListener('click', function () {
        state.autoRotate = !state.autoRotate;
        autoBtn.textContent = state.autoRotate ? '⏸ Auto-giro' : '▶ Auto-giro';
      });
    }

    if (zoomInBtn) {
      zoomInBtn.addEventListener('click', function () {
        state.zoom = Math.min(2.1, +(state.zoom + 0.2).toFixed(2));
      });
    }

    if (zoomOutBtn) {
      zoomOutBtn.addEventListener('click', function () {
        state.zoom = Math.max(0.65, +(state.zoom - 0.2).toFixed(2));
      });
    }

    if (resetBtn) {
      resetBtn.addEventListener('click', function () {
        state.zoom = 1;
        state.panX = 0;
        state.panY = 0;
        state.mat = createInitialMat();
      });
    }

    document.querySelectorAll('#iatlas-map-section .im-chip').forEach(function (chip) {
      chip.addEventListener('click', function () {
        const t = chip.dataset.type;
        if (!t || !(t in state.activeTypes)) return;
        state.activeTypes[t] = !state.activeTypes[t];
        chip.classList.toggle('active', state.activeTypes[t]);
        chip.setAttribute('aria-pressed', String(state.activeTypes[t]));
        renderInspector();
      });
    });

    if (typeof ResizeObserver !== 'undefined') {
      new ResizeObserver(resize).observe(stage);
    } else {
      window.addEventListener('resize', resize);
    }

    resize();
    renderInspector();
    requestAnimationFrame(draw);
  }

  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', initInterconnectionMap);
  } else {
    initInterconnectionMap();
  }
})();
