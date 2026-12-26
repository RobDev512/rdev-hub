/**
 * =========================================================================
 * IATLAS v1.2 · CATÁLOGO BASE DE 25 PLATAFORMAS INDEPENDIENTES
 * - Conserva las 25 IAs originales (Muse y Meta AI estrictamente separados)
 * - Usa plantillas dinámicas ({{model}}, {{lineup}}, {{context}}, {{releaseDate}})
 *   para que textos, tarjetas, podio y recomendador se actualicen solos con OpenRouter.
 * =========================================================================
 */
(function () {
'use strict';

const APP_VERSION = 'v1.2';
const APP_RELEASE_NAME = 'Constelación Viva';
const DATA_SNAPSHOT_LABEL = '24 Dic 2026';

const DEFAULT_PLATFORMS = [
// =========================================================================
// ASISTENTES (11 PLATAFORMAS INDEPENDIENTES)
// =========================================================================
{
id: 'claude',
rank: 1,
rank3d: null,
isMultiModel: false,
name: 'Claude',
company: 'Anthropic',
domain: 'claude.ai',
monogram: 'CL',
brandColor: '#d97757',
logoType: 'favicon',
desktopApp: true,
desktopNote: 'Windows y macOS (Claude Desktop + MCP + Claude Code)',
openRouterPrefixes: ['anthropic/'],
syncRule: {
prefixes: ['anthropic/'],
flagshipRx: /(opus|fable|sonnet)/i,
excludeRx: /(instant|claude-2|claude-1|:free|:beta)/i
},
model: 'Claude Opus 5.6',
lineup: ['Claude Opus 5.6', 'Claude Sonnet 5.6', 'Claude Fable 5.2 Max'],
subModels: 'Claude Opus 5.6, Claude Sonnet 5.6, Claude Fable 5.2 Max · 1M de contexto + conectores MCP',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Conectores MCP nativos',
contextText: '1M tokens',
aaIndex: 65,
aaExact: 65.0,
aaDetail: 'Líder Código y Agentes',
lmArena: 1514,
lmArenaNote: 'Líder en WebDev, Código y Agentes',
rankBadge: '🥇 #1 LLM',
releaseDate: '21 Dic 2026',
category: 'Asistentes',
pricingType: 'Freemium',
priceTags: ['Freemium'],
priceText: '$0 / Pro $20 / Max $100+',
summary: 'Líder absoluto en razonamiento agéntico, programación y WebDev impulsado por Claude Opus 5.6 con 1M de contexto y conectores MCP nativos.',
summaryTemplate: 'Líder absoluto en razonamiento agéntico, programación y WebDev impulsado por {{model}} ({{context}}), con familia activa {{lineup}} y servidores MCP nativos.',
pros: [
'Referente #1 en arquitectura de software, terminal y desarrollo web agéntico.',
'App de escritorio con conectores MCP para controlar Blender, GitHub y archivos locales.',
'Redacción natural, clara y estructurada sin relleno innecesario.'
],
cons: [
'Límites de mensajes exigentes en el plan gratuito.',
'No incluye generación nativa de imágenes ni video.'
],
url: 'https://claude.ai'
},
{
id: 'chatgpt',
rank: 2,
rank3d: null,
isMultiModel: false,
name: 'ChatGPT',
company: 'OpenAI',
domain: 'chatgpt.com',
monogram: 'GP',
brandColor: '#10a37f',
logoType: 'favicon',
desktopApp: true,
desktopNote: 'Windows y macOS (App oficial + voz y Codex)',
openRouterPrefixes: ['openai/'],
syncRule: {
prefixes: ['openai/'],
flagshipRx: /(gpt-[5-9]|o[3-9]|astra|sol|luna)/i,
excludeRx: /(whisper|tts|dall|embedding|moderation|realtime|audio|batch|oss|:free|:beta)/i
},
model: 'GPT-6.3 Astra',
lineup: ['GPT-6.3 Astra', 'GPT-6.2 Sol', 'GPT-Live 1.2'],
subModels: 'GPT-6.3 Astra, GPT-6.2 Sol, GPT-Live 1.2 · Voz en vivo e imagen nativa',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Voz en vivo e imagen integrada',
contextText: '400K–1M tokens',
aaIndex: 62,
aaExact: 62.4,
aaDetail: 'Multimodal + Voz',
lmArena: 1510,
lmArenaNote: 'Top multimodal + voz e imagen',
rankBadge: '🥈 #2 LLM',
releaseDate: '11 Dic 2026',
category: 'Asistentes',
pricingType: 'Freemium',
priceTags: ['Freemium'],
priceText: '$0 / Plus $20 / Pro $200',
summary: 'Asistente multimodal todo-en-uno encabezado por GPT-6.3 Astra con voz en tiempo real, investigación profunda y generación de imágenes integrada.',
summaryTemplate: 'Asistente multimodal todo-en-uno encabezado por {{model}} ({{context}}). Su línea actual ({{lineup}}) combina razonamiento profundo, voz en vivo y edición visual.',
pros: [
'Potencia todoterreno en razonamiento, matemáticas, análisis de archivos y código.',
'Generación y edición visual integrada, voz en vivo natural y memoria persistente.',
'App nativa para Windows y macOS con atajo rápido sobre cualquier ventana.'
],
cons: [
'El máximo cómputo de los modelos tope requiere Plus o Pro ($200).',
'En sesiones largas de terminal agéntica, Claude mantiene ligera ventaja.'
],
url: 'https://chatgpt.com'
},
{
id: 'gemini',
rank: 3,
rank3d: null,
isMultiModel: false,
name: 'Gemini',
company: 'Google',
domain: 'gemini.google.com',
monogram: 'GM',
brandColor: '#2563eb',
logoType: 'favicon',
desktopApp: true,
desktopNote: 'App de escritorio + integración Workspace, Android y Antigravity',
openRouterPrefixes: ['google/'],
syncRule: {
prefixes: ['google/'],
flagshipRx: /(gemini-[3-9]|neon|carbon|helium|titanium|pro|flash)/i,
excludeRx: /(gemma|embedding|imagen|veo|learnlm|banana|:free|:beta)/i
},
model: 'Gemini 4 Neon',
lineup: ['Gemini 4 Neon', 'Gemini Helium', 'Gemini 4 Carbon'],
subModels: 'Gemini 4 Neon, Gemini Helium (ultra rápido), Gemini 4 Carbon · Contexto 1M–2M',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Multimodalidad nativa Google',
contextText: '1M–2M tokens',
aaIndex: 62,
aaExact: 61.8,
aaDetail: 'Multimodal 1M–2M',
lmArena: 1527,
lmArenaNote: '#1 LMArena Texto + Multimodalidad',
rankBadge: '🥉 #3 LLM',
releaseDate: '18 Dic 2026',
category: 'Asistentes',
pricingType: 'Freemium',
priceTags: ['Freemium'],
priceText: '$0 / AI Pro $19.99 / Ultra',
summary: 'Multimodalidad nativa líder con Gemini 4 Neon y Gemini Helium, ventana de 1M–2M de contexto e integración total con Google Workspace, Android y Antigravity.',
summaryTemplate: 'Multimodalidad nativa líder con {{model}} ({{context}}) y la línea {{lineup}}. Analiza video, audio, PDFs extensos y código conectado con Google Workspace y Antigravity.',
pros: [
'Comprensión nativa de video, audio, PDFs masivos y código en Canvas.',
'Excelente equilibrio entre potencia (Neon/Carbon) y velocidad extrema (Helium).',
'Integración directa con Google Drive, Docs, Gmail, YouTube, Android y Antigravity.'
],
cons: [
'Las cuotas máximas de los modelos frontera requieren AI Pro o Ultra.',
'Elegir entre sus variantes (Neon, Carbon, Helium) requiere ubicar su perfil.'
],
url: 'https://gemini.google.com'
},
{
id: 'muse',
rank: 4,
rank3d: null,
isMultiModel: false,
name: 'Muse',
company: 'Meta · App Agente',
domain: 'muse.meta.ai',
monogram: 'm',
brandColor: '#0066ff',
logoType: 'muse-svg',
desktopApp: false,
desktopNote: 'Web y app móvil (independiente de Meta AI)',
openRouterPrefixes: ['meta/'],
syncRule: {
prefixes: ['meta/', 'meta-llama/'],
flagshipRx: /(muse|wonder|ember|glimmer)/i,
excludeRx: /(llama|guard|image|:free|:beta)/i
},
model: 'Muse Wonder Full',
lineup: ['Muse Wonder Full', 'Muse Ember 1.1', 'Muse Glimmer 1.5'],
subModels: 'Muse Wonder Full (agente frontera) · Muse Ember 1.1 y Glimmer 1.5 (rápidos)',
subModelsTemplate: 'Familia Muse activa: {{lineup}} · Contexto: {{context}} · Separado de Meta AI',
contextText: '256K tokens',
aaIndex: 50,
aaExact: 50.0,
aaDetail: 'App Agente · Ember/Wonder',
lmArena: 1512,
lmArenaNote: 'Muse Wonder · 1512 Elo',
rankBadge: '#4 LLM',
extraBadge: 'Separado de Meta AI',
releaseDate: '18 Dic 2026',
category: 'Asistentes',
pricingType: 'Freemium',
priceTags: ['Freemium'],
priceText: '$0 app / Muse Code Pro desde $50',
summary: 'App agente autónoma de Meta (separada de Meta AI): Muse Wonder Full lidera en tareas agénticas junto a Muse Ember 1.1 y Glimmer 1.5.',
summaryTemplate: 'App agente autónoma de Meta (independiente de Meta AI) impulsada por {{model}} ({{context}}) junto a {{lineup}}, pensada para proyectos largos y código autónomo.',
pros: [
'#4 global en inteligencia agéntica con Muse Wonder Full y gran adopción con Ember/Glimmer.',
'Experiencia separada y mucho más profunda que el chat casual de Meta AI.',
'Pensada para seguimiento continuo de proyectos y tareas complejas.'
],
cons: [
'Las capacidades tope de Wonder Full se concentran en Muse Code.',
'Ecosistema de integraciones de terceros aún más joven que el Top 3.'
],
url: 'https://muse.meta.ai'
},
{
id: 'kimi',
rank: 5,
rank3d: null,
isMultiModel: false,
name: 'Kimi',
company: 'Moonshot AI',
domain: 'kimi.com',
monogram: 'KM',
brandColor: '#0f172a',
logoType: 'favicon',
desktopApp: true,
desktopNote: 'Web y app de escritorio + agentes de documentos',
openRouterPrefixes: ['moonshotai/'],
syncRule: {
prefixes: ['moonshotai/'],
flagshipRx: /(kimi|moonshot)/i,
excludeRx: /(:free|:beta)/i
},
model: 'Kimi K3.2 Flash',
lineup: ['Kimi K3.2 Flash', 'Kimi K3.1 Pro'],
subModels: 'Kimi K3.2 Flash y K3.1 Pro · Lectura masiva, STEM y terminal agéntica',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Especialista en documentos largos',
contextText: '1M tokens',
aaIndex: 47,
aaExact: 47.0,
aaDetail: '47 pts · Contexto Largo',
lmArena: 1475,
lmArenaNote: 'Líder asiático en contexto y terminal',
rankBadge: '#5 LLM',
releaseDate: '22 Dic 2026',
category: 'Asistentes',
pricingType: 'Freemium',
priceTags: ['Freemium'],
priceText: '$0 / planes mensuales',
summary: 'Referente en razonamiento largo, matemáticas, terminal y lectura de documentos masivos encabezado por Kimi K3.2 Flash.',
summaryTemplate: 'Referente en razonamiento largo, STEM y terminal encabezado por {{model}} ({{context}}) junto a {{lineup}}. Ideal para analizar repositorios y PDFs técnicos enormes.',
pros: [
'Rendimiento sobresaliente en lectura de documentos técnicos extensos y terminal.',
'Capa gratuita generosa con app de escritorio y web muy fluidas.',
'Excelente retención de detalles en conversaciones largas.'
],
cons: [
'Menor integración nativa con suites de productividad occidentales.',
'Algunas funciones experimentales llegan primero en chino o inglés.'
],
url: 'https://kimi.com'
},
{
id: 'qwen',
rank: 6,
rank3d: null,
isMultiModel: false,
name: 'Qwen',
company: 'Alibaba',
domain: 'chat.qwen.ai',
monogram: 'QW',
brandColor: '#6366f1',
logoType: 'favicon',
desktopApp: true,
desktopNote: 'App de escritorio + modelos open-weight para Ollama / LM Studio',
openRouterPrefixes: ['qwen/'],
syncRule: {
prefixes: ['qwen/'],
flagshipRx: /(qwen[3-9]|qwq)/i,
excludeRx: /(embedding|rerank|vl-7b|:free|:beta)/i
},
model: 'Qwen4-Max',
lineup: ['Qwen4-Max', 'Qwen3 Coder', 'Qwen3 Next'],
subModels: 'MoE 2.4T (71B activos) · Visión nativa texto/imagen/video · 1M contexto',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Ecosistema open-weight líder',
contextText: '1M tokens',
aaIndex: 43,
aaExact: 43.0,
aaDetail: 'MoE 2.4T · Open-Weight',
lmArena: 1465,
lmArenaNote: 'Top 6 global · Visión nativa',
rankBadge: '#6 LLM',
releaseDate: 'Nov 2026',
category: 'Asistentes',
pricingType: 'Open Source',
priceTags: ['Open Source', 'Freemium'],
priceText: 'App gratis / API accesible · Familia Open-Weight',
summary: 'Arquitectura MoE de gran escala con Qwen4-Max, visión nativa en texto/imagen/video y uno de los mejores ecosistemas open-weight para correr en local.',
summaryTemplate: 'Potente ecosistema abierto liderado por {{model}} ({{context}}) junto a {{lineup}}, con visión nativa y versiones open-weight ideales para correr local en tu GPU.',
pros: [
'Excelente desempeño en código, matemáticas y visión multimodal nativa.',
'Gran familia de pesos abiertos para ejecutar offline con Ollama o LM Studio.',
'Precios de API muy competitivos y app gratuita muy completa.'
],
cons: [
'Los modelos Max operan en nube mientras las variantes locales se liberan por fases.',
'Funciones de voz en vivo menos pulidas que en el Top 3.'
],
url: 'https://chat.qwen.ai'
},
{
id: 'grok',
rank: 7,
rank3d: null,
isMultiModel: false,
name: 'Grok',
company: 'xAI',
domain: 'grok.com',
monogram: 'X',
brandColor: '#111827',
logoType: 'favicon',
desktopApp: false,
desktopNote: 'Web y app móvil (integrado con X)',
openRouterPrefixes: ['x-ai/'],
syncRule: {
prefixes: ['x-ai/'],
flagshipRx: /(grok-[3-9])/i,
excludeRx: /(vision-beta|:free|:beta)/i
},
model: 'Grok 4.7 Xhigh',
lineup: ['Grok 4.7 Xhigh', 'Grok 4.6'],
subModels: 'Grok 4.7 Xhigh · Integración en vivo con X y Grok Imagine',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Noticias en tiempo real en X',
contextText: '256K tokens',
aaIndex: 35,
aaExact: 35.0,
aaDetail: '35 pts · Tiempo Real X',
lmArena: 1458,
lmArenaNote: 'Noticias en vivo en X',
rankBadge: '#7 LLM',
releaseDate: 'Dic 2026',
category: 'Asistentes',
pricingType: 'Freemium',
priceTags: ['Freemium'],
priceText: 'Gratis limitado / SuperGrok $30',
summary: 'Conectado en tiempo real al pulso de noticias y tendencias en X con Grok 4.7 Xhigh, estilo directo y generación visual propia.',
summaryTemplate: 'Conectado en tiempo real al pulso de X con {{model}} ({{context}}). Su línea {{lineup}} ofrece tono directo, búsqueda viva y generación visual integrada.',
pros: [
'Acceso en tiempo real a eventos, conversaciones y tendencias de X.',
'Estilo ágil y directo para lluvia de ideas y síntesis rápida.',
'Incluye generación visual integrada dentro del mismo chat.'
],
cons: [
'En benchmarks de agentes complejos queda por detrás del Top 6.',
'SuperGrok ($30/mes) cuesta más que las suscripciones estándar.'
],
url: 'https://grok.com'
},
{
id: 'deepseek',
rank: 8,
rank3d: null,
isMultiModel: false,
name: 'DeepSeek',
company: 'DeepSeek',
domain: 'chat.deepseek.com',
monogram: 'DS',
brandColor: '#4d6bfe',
logoType: 'favicon',
desktopApp: false,
desktopNote: 'Web y API (ejecutable local vía Ollama / LM Studio)',
openRouterPrefixes: ['deepseek/'],
syncRule: {
prefixes: ['deepseek/'],
flagshipRx: /(deepseek-v|deepseek-r)/i,
excludeRx: /(distill|:free|:beta)/i
},
model: 'DeepSeek V4.1 Flash 1214',
lineup: ['DeepSeek V4.1 Flash 1214', 'DeepSeek V4.1 Flash', 'DeepSeek V4 Pro'],
subModels: 'DeepSeek V4.1 Flash 1214 · Pesos abiertos · Eficiencia extrema',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Pesos abiertos y costo mínimo',
contextText: '256K tokens',
aaIndex: 34,
aaExact: 34.0,
aaDetail: 'Open Source · Ultra Barato',
lmArena: 1455,
lmArenaNote: 'Líder en costo/eficiencia y volumen',
rankBadge: '#8 LLM',
releaseDate: '14 Dic 2026',
category: 'Asistentes',
pricingType: 'Open Source',
priceTags: ['Open Source', 'Gratis'],
priceText: 'App gratis · Pesos abiertos y API económica',
summary: 'Referente open-source por su extraordinaria relación rendimiento/costo con DeepSeek V4.1 Flash 1214 en lógica, matemáticas y código.',
summaryTemplate: 'Referente open-source en rendimiento/costo con {{model}} ({{context}}) y la serie {{lineup}}. Ideal para programación y razonamiento a costo mínimo o en local.',
pros: [
'Pesos abiertos para auto-hospedaje y uso gratuito en web y móvil.',
'Costo de API diminuto con gran claridad explicando matemáticas y código.',
'Altísima velocidad de respuesta y adopción masiva en OpenRouter.'
],
cons: [
'Sin generación nativa de imágenes, audio ni video.',
'En tareas agénticas extremas sigue detrás del Top 4.'
],
url: 'https://chat.deepseek.com'
},
{
id: 'lechat',
rank: 9,
rank3d: null,
isMultiModel: false,
name: 'Mistral Vibe',
company: 'Mistral AI',
domain: 'chat.mistral.ai',
monogram: 'MS',
brandColor: '#f97316',
logoType: 'favicon',
desktopApp: false,
desktopNote: 'Web (Le Chat) + CLI Mistral Vibe + pesos abiertos',
openRouterPrefixes: ['mistralai/'],
syncRule: {
prefixes: ['mistralai/'],
flagshipRx: /(mistral-[4-9]|large|codestral|devstral)/i,
excludeRx: /(embed|ocr|moderation|voxtral|batch|:free|:beta)/i
},
model: 'Mistral 5 Flash',
lineup: ['Mistral 5 Flash', 'Mistral Large 4', 'Codestral'],
subModels: 'Mistral 5 Flash · Pesos abiertos · Flash Answers · Ciberseguridad',
subModelsTemplate: 'Familia activa: {{lineup}} · Contexto: {{context}} · Velocidad europea',
contextText: '256K tokens',
aaIndex: 28,
aaExact: 28.0,
aaDetail: 'Open-Weight · Flash',
lmArena: 1425,
lmArenaNote: 'Velocidad europea + Open-Weight',
rankBadge: '#9 LLM',
extraBadge: 'Antes Le Chat',
releaseDate: '17 Dic 2026',
category: 'Asistentes',
pricingType: 'Open Source',
priceTags: ['Open Source', 'Freemium'],
priceText: '$0 / Pro $14.99 · Pesos abiertos',
summary: 'Asistente europeo ultrarrápido encabezado por Mistral 5 Flash con pesos abiertos, fuerte enfoque en privacidad, CLI y ciberseguridad.',
summaryTemplate: 'Asistente europeo ultrarrápido encabezado por {{model}} ({{context}}) junto a {{lineup}}. Destaca por baja latencia, privacidad y despliegue abierto.',
pros: [
'Respuestas ultrarrápidas (Flash Answers) y excelente redacción en español.',
'Modelos de pesos abiertos con fuerte enfoque europeo de privacidad.',
'Muy valorado en despliegues locales, CLI y ciberseguridad.'
],
cons: [
'Puntaje más discreto en razonamiento frontera extremo.',
'Menos funciones agénticas prolongadas que el Top 4.'
],
url: 'https://chat.mistral.ai'
},
{
id: 'meta-ai',
rank: 10,
rank3d: null,
isMultiModel: false,
name: 'Meta AI',
company: 'Meta',
domain: 'meta.ai',
monogram: 'MA',
brandColor: '#0284c7',
logoType: 'favicon',
desktopApp: false,
desktopNote: 'Integrado en WhatsApp, Instagram, Messenger y Web (separado de Muse)',
openRouterPrefixes: ['meta-llama/'],
syncRule: {
prefixes: ['meta-llama/'],
flagshipRx: /(llama-[3-9])/i,
excludeRx: /(muse|guard|vision|:free|:beta)/i
},
model: 'Meta AI Chat (Llama)',
lineup: ['Meta AI Chat', 'Llama Open Weights'],
subModels: 'Integración rápida en WhatsApp, Instagram, Messenger y Web (independiente de Muse)',
subModelsTemplate: 'Motor conversacional cotidiano ({{lineup}}) integrado en WhatsApp, Instagram y Web · Independiente de Muse',
contextText: '128K tokens',
aaIndex: 25,
aaExact: 25.0,
aaDetail: 'Chat rápido ~25',
lmArena: 1395,
lmArenaNote: 'Asistente cotidiano gratuito',
rankBadge: '#10 LLM',
extraBadge: 'Separado de Muse',
releaseDate: '2026',
category: 'Asistentes',
pricingType: 'Gratis',
priceTags: ['Gratis'],
priceText: '100% Gratis (WhatsApp, IG y Web)',
summary: 'Asistente rápido y totalmente gratuito integrado en WhatsApp, Instagram y Web para consultas cotidianas; independiente del agente avanzado Muse.',
summaryTemplate: 'Asistente rápido y 100% gratuito en WhatsApp, Instagram y Web impulsado por {{model}}; totalmente independiente del agente de frontera Muse.',
pros: [
'100% gratuito y disponible al instante dentro de WhatsApp e Instagram.',
'Muy rápido para preguntas breves, resúmenes cortos e imágenes casuales.',
'Sin fricción ni instalaciones extra si ya usas las apps de Meta.'
],
cons: [
'Inteligencia modesta (~25 AA) para programación avanzada o análisis complejos.',
'Separado del motor más potente de Meta (Muse Wonder / Ember).'
],
url: 'https://www.meta.ai'
},
{
id: 'ms-copilot',
rank: null,
rank3d: null,
isMultiModel: true,
name: 'Microsoft Copilot',
company: 'Microsoft',
domain: 'copilot.microsoft.com',
monogram: 'MC',
brandColor: '#0ea5e9',
logoType: 'ms-copilot',
desktopApp: true,
desktopNote: 'App nativa integrada en Windows 11, Edge y Microsoft 365',
openRouterPrefixes: ['microsoft/'],
syncRule: {
prefixes: ['microsoft/'],
flagshipRx: /(mai|phi|wizard)/i,
excludeRx: /(:free|:beta)/i
},
model: 'Familia MAI · Multi-modelo',
lineup: ['Familia MAI', 'GPT', 'Claude'],
subModels: 'Modelos MAI propios + GPT y Claude integrados en Windows 11 y Microsoft 365',
subModelsTemplate: 'Orquestador Multi-modelo ({{lineup}} + GPT/Claude) nativo en Windows 11, Word, Excel y Teams',
contextText: '128K+ tokens',
aaIndex: null,
aaExact: null,
aaDetail: 'Multi-modelo',
lmArena: null,
lmArenaNote: 'Windows 11 + Microsoft 365',
rankBadge: 'Multi-modelo',
extraBadge: 'Windows + M365',
releaseDate: 'Nov 2026',
category: 'Asistentes',
pricingType: 'Freemium',
priceTags: ['Freemium'],
priceText: '$0 / Pro $20 / Microsoft 365',
summary: 'Orquesta los modelos propios de la familia MAI junto con GPT y Claude, integrado de forma nativa en Windows 11, Edge, Word, Excel y Teams.',
summaryTemplate: 'Orquesta los modelos propios ({{model}}) junto con GPT y Claude, integrado de forma nativa en Windows 11, Edge, Word, Excel y Teams.',
pros: [
'Integración nativa inigualable con Windows 11, Word, Excel, PowerPoint y Teams.',
'Combina automáticamente modelos MAI con motores frontera de OpenAI y Anthropic.',
'Ideal para flujos de oficina, hojas de cálculo y correos corporativos.'
],
cons: [
'El acceso completo dentro de Office/Microsoft 365 requiere suscripción.',
'La selección manual de cada motor interno es limitada en el plan gratis.'
],
url: 'https://copilot.microsoft.com'
},

// =========================================================================
// INVESTIGACIÓN (2 PLATAFORMAS)
// =========================================================================
{
  id: 'perplexity',
  rank: null,
  rank3d: null,
  isMultiModel: true,
  name: 'Perplexity',
  company: 'Perplexity AI',
  domain: 'perplexity.ai',
  monogram: 'PX',
  brandColor: '#8b5cf6',
  logoType: 'favicon',
  desktopApp: true,
  desktopNote: 'App Windows/macOS, navegador Comet y Perplexity CLI',
  openRouterPrefixes: ['perplexity/'],
  syncRule: {
    prefixes: ['perplexity/'],
    flagshipRx: /(sonar|deep-research)/i,
    excludeRx: /(:free|:beta)/i
  },
  model: 'Perplexity Computer & Sonar',
  lineup: ['Sonar Deep Research', 'Perplexity Computer', 'Perplexity CLI'],
  subModels: 'Búsqueda en tiempo real con citas, Sonar, Model Council y Perplexity CLI',
  subModelsTemplate: 'Motores activos: {{lineup}} · Búsqueda web con citas verificadas ({{releaseDate}})',
  contextText: 'Web en vivo',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Multi-modelo',
  lmArena: null,
  lmArenaNote: 'Citas web verificadas',
  rankBadge: 'Multi-modelo',
  extraBadge: 'Investigación Live',
  releaseDate: 'Dic 2026',
  category: 'Investigación',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / Pro $20 / Max $200',
  summary: 'Buscador e investigador con IA que cita cada fuente en vivo; incorpora Perplexity Computer, Sonar y orquestación multi-modelo.',
  summaryTemplate: 'Buscador e investigador con citas verificables en tiempo real impulsado por {{model}} ({{lineup}}) y selector multi-modelo.',
  pros: [
    'Cada respuesta enlaza directamente a fuentes verificables en tiempo real.',
    'Perplexity Computer y Deep Research automatizan reportes profundos.',
    'Cuenta con app de escritorio y CLI propio para terminal.'
  ],
  cons: [
    'Las investigaciones profundas intensivas requieren Pro ($20) o Max ($200).',
    'Menos orientado a escritura creativa libre que un asistente general.'
  ],
  url: 'https://www.perplexity.ai'
},
{
  id: 'notebooklm',
  rank: null,
  rank3d: null,
  isMultiModel: false,
  name: 'Gemini Notebook',
  company: 'Google',
  domain: 'notebooklm.google.com',
  monogram: 'GN',
  brandColor: '#7c3aed',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Aplicación Web y móvil (antes NotebookLM)',
  openRouterPrefixes: [],
  model: 'Gemini Notebook (antes NotebookLM)',
  lineup: ['Audio Overviews', 'Video Overviews', 'Mapas Mentales'],
  subModels: 'Audio/Video Overviews, mapas mentales, presentaciones, flashcards y citas exactas',
  contextText: 'Tus fuentes y PDFs',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Estudio y fuentes',
  lmArena: null,
  lmArenaNote: 'Basado en tus PDFs y notas',
  rankBadge: 'Estudio #1',
  extraBadge: 'Antes NotebookLM',
  releaseDate: 'Nov 2026',
  category: 'Investigación',
  pricingType: 'Gratis',
  priceTags: ['Gratis', 'Freemium'],
  priceText: 'Gratis (cuotas ampliadas en AI Pro)',
  summary: 'Transforma tus propios PDFs, apuntes, enlaces y videos de YouTube en resúmenes con citas exactas, podcasts interactivos, videos resumen y guías de estudio.',
  pros: [
    'Gratis con generoso límite de cuadernos y alucinaciones mínimas al ceñirse a tus fuentes.',
    'Genera podcasts (Audio Overviews), videos resumen, mapas mentales y cuestionarios.',
    'Perfecto para estudiar exámenes, tesis y exposiciones.'
  ],
  cons: [
    'Solo razona sobre los documentos o enlaces que cargues en el cuaderno.',
    'Límites masivos de fuentes y funciones avanzadas requieren AI Pro.'
  ],
  url: 'https://notebooklm.google.com'
},

// =========================================================================
// PROGRAMACIÓN (2 PLATAFORMAS)
// =========================================================================
{
  id: 'github-copilot',
  rank: null,
  rank3d: null,
  isMultiModel: true,
  name: 'GitHub Copilot',
  company: 'GitHub / Microsoft',
  domain: 'github.com',
  monogram: 'GH',
  brandColor: '#1f2328',
  logoType: 'github-copilot-svg',
  desktopApp: true,
  desktopNote: 'Integrado en VS Code, Visual Studio, JetBrains, Xcode y CLI',
  openRouterPrefixes: [],
  model: 'MAI Code 2 / Fusion · Multi-modelo',
  lineup: ['MAI Code 2', 'Claude', 'GPT', 'Gemini'],
  subModels: 'MAI Code 2 + Claude + GPT + Gemini · VS Code, JetBrains, CLI y Pull Requests',
  contextText: 'Repositorio completo',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Multi-modelo',
  lmArena: null,
  lmArenaNote: 'VS Code / GitHub nativo',
  rankBadge: 'Multi-modelo',
  extraBadge: 'Desde $0 / $10',
  releaseDate: 'Dic 2026',
  category: 'Programación',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 Free / Pro $10 / Pro+ $39',
  summary: 'Copiloto y agente de código integrado nativamente en VS Code, JetBrains y GitHub; combina MAI Code 2 con Claude, GPT y Gemini para edición y Pull Requests.',
  pros: [
    'Planes accesibles desde $0 (Free) y $10/mes (Pro) con integración oficial en GitHub.',
    'Orquesta MAI Code 2 junto con modelos Claude, GPT y Gemini directo en tu IDE.',
    'Muy útil para escribir scripts Python (bpy) y add-ons de Blender.'
  ],
  cons: [
    'Las peticiones premium con modelos frontera consumen rápido la cuota mensual.',
    'Para sesiones agénticas muy intensas puede requerir Pro+.'
  ],
  url: 'https://github.com/features/copilot'
},
{
  id: 'cursor',
  rank: null,
  rank3d: null,
  isMultiModel: true,
  name: 'Cursor',
  company: 'Anysphere',
  domain: 'cursor.com',
  monogram: 'CU',
  brandColor: '#10b981',
  logoType: 'favicon',
  desktopApp: true,
  desktopNote: 'IDE nativo de escritorio (Windows, macOS y Linux)',
  openRouterPrefixes: [],
  model: 'Cursor · Voz + Cloud Agents',
  lineup: ['Composer Multi-modelo', 'Chat de Voz', 'Cloud Agents', 'MCP'],
  subModels: 'Edición multi-archivo, Chat de Voz, Cloud Agents y soporte MCP',
  contextText: 'Workspace completo',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'IDE Agéntico',
  lmArena: null,
  lmArenaNote: 'Voz + Cloud Agents',
  rankBadge: 'Multi-modelo',
  extraBadge: 'IDE Escritorio',
  releaseDate: 'Nov 2026',
  category: 'Programación',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / Pro $20 / Ultra',
  summary: 'El editor de código impulsado por IA referente para refactorizar proyectos completos; integra Chat de Voz con agentes, Cloud Agents y servidores MCP.',
  pros: [
    'Edición multi-archivo rapidísima con comprensión profunda de todo el repositorio.',
    'Integra Chat de Voz, Cloud Agents en segundo plano y herramientas MCP.',
    'Compatible con tus extensiones, temas y atajos habituales de VS Code.'
  ],
  cons: [
    'El nivel gratuito se agota rápido en proyectos activos.',
    'El uso intensivo de Cloud Agents requiere plan Pro o Ultra.'
  ],
  url: 'https://cursor.com'
},

// =========================================================================
// IMÁGENES (2 PLATAFORMAS)
// =========================================================================
{
  id: 'midjourney',
  rank: null,
  rank3d: null,
  isMultiModel: false,
  name: 'Midjourney',
  company: 'Midjourney',
  domain: 'midjourney.com',
  monogram: 'MJ',
  brandColor: '#db2777',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Editor Web unificado y Discord',
  openRouterPrefixes: [],
  model: 'Midjourney V8.2 + Niji V8',
  lineup: ['V8.2', 'Niji V8', 'Editor 2K'],
  subModels: 'Editor web unificado, HD 2K nativo, personalización de estilo y anime Niji V8',
  contextText: 'Imagen 2K + Estilo',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Estética #1',
  lmArena: null,
  lmArenaNote: 'V8.2 + Niji V8',
  rankBadge: 'Arte #1',
  extraBadge: 'Niji V8',
  releaseDate: 'Nov 2026',
  category: 'Imágenes',
  pricingType: 'De pago',
  priceTags: ['De pago'],
  priceText: 'Desde $10/mes',
  summary: 'Estándar de oro en estética fotográfica, iluminación cinematográfica e ilustración artística con V8.2 y el recién estrenado Niji V8 para anime.',
  pros: [
    'Calidad visual, composición e iluminación líderes en la industria.',
    'Editor web unificado con personalización de estilo y salida 2K nativa.',
    'Niji V8 ofrece resultados sobresalientes en ilustración anime y conceptual.'
  ],
  cons: [
    'No ofrece plan gratuito permanente (suscripción desde $10/mes).',
    'Para tipografía exacta y vectores SVG editables, Ideogram es más práctico.'
  ],
  url: 'https://www.midjourney.com'
},
{
  id: 'ideogram',
  rank: null,
  rank3d: null,
  isMultiModel: false,
  name: 'Ideogram',
  company: 'Ideogram',
  domain: 'ideogram.ai',
  monogram: 'ID',
  brandColor: '#ec4899',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Plataforma Web + API',
  openRouterPrefixes: [],
  model: 'Ideogram 4.6 + Vector',
  lineup: ['Ideogram 4.6', 'Ideogram Vector SVG'],
  subModels: 'Tipografía precisa, paletas de marca 2K y exportación SVG vectorial',
  contextText: 'Diseño 2K + SVG',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Diseño + SVG',
  lmArena: null,
  lmArenaNote: 'Tipografía y Vectores',
  rankBadge: 'Diseño y SVG',
  extraBadge: 'Vector SVG',
  releaseDate: '19 Nov 2026',
  category: 'Imágenes',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / planes desde $8/mes',
  summary: 'Especialista en diseño gráfico, carteles, logos y texto perfectamente legible dentro de imágenes con 4.6 y salida editable en SVG gracias a Vector.',
  pros: [
    'Precisión líder para renderizar texto sin errores en pósters y portadas.',
    'Ideogram Vector permite exportar logotipos e íconos en formato SVG editable.',
    'Plan gratuito funcional y suscripciones económicas desde $8/mes.'
  ],
  cons: [
    'En el plan gratuito las imágenes son públicas y tienen cola de espera.',
    'En fotorrealismo artístico puro Midjourney V8.2 mantiene ligera ventaja.'
  ],
  url: 'https://ideogram.ai'
},

// =========================================================================
// VIDEO Y AUDIO (4 PLATAFORMAS)
// =========================================================================
{
  id: 'kling',
  rank: null,
  rank3d: null,
  isMultiModel: false,
  name: 'Kling AI',
  company: 'Kuaishou',
  domain: 'klingai.com',
  monogram: 'KL',
  brandColor: '#f59e0b',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Plataforma Web y móvil',
  openRouterPrefixes: [],
  model: 'Kling 4.0 · 4K',
  lineup: ['Kling 4.0', 'Motion Control 3.0', 'Kling Canvas'],
  subModels: 'Salida 4K nativa, física realista, Motion Control 3.0 y Kling Canvas',
  contextText: 'Video 4K nativo',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Video 4K',
  lmArena: 1132,
  lmArenaNote: 'Video 4K + Motion Control',
  rankBadge: 'Video 4K',
  releaseDate: '17 Nov 2026',
  category: 'Video y Audio',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 créditos diarios / desde $8/mes',
  summary: 'Generador de video de alta fidelidad con resolución 4K nativa, simulación física convincente y control detallado de movimiento facial y corporal.',
  pros: [
    'Calidad 4K nativa con gran coherencia de movimiento y física realista.',
    'Motion Control 3.0 permite dirigir gestos, poses y cámara con precisión.',
    'Ofrece créditos diarios gratuitos para experimentar.'
  ],
  cons: [
    'Renderizar en 4K consume créditos rápidamente y puede haber cola en gratis.',
    'Secuencias complejas exigen indicaciones claras de cámara.'
  ],
  url: 'https://klingai.com'
},
{
  id: 'runway',
  rank: null,
  rank3d: null,
  isMultiModel: false,
  name: 'Runway',
  company: 'Runway',
  domain: 'runwayml.com',
  monogram: 'RW',
  brandColor: '#d97706',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Estudio Web de video y VFX',
  openRouterPrefixes: [],
  model: 'Runway Gen-4.5',
  lineup: ['Gen-4.5', 'Act-One', 'VFX Nodos'],
  subModels: 'Control de cámara, consistencia de personajes, workflows por nodos y VFX',
  contextText: 'Video + VFX Pro',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Estudio VFX',
  lmArena: null,
  lmArenaNote: 'Control de cámara Pro',
  rankBadge: 'Video Pro',
  releaseDate: '2026',
  category: 'Video y Audio',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / Standard $15 / Pro $35',
  summary: 'Estudio audiovisual profesional con IA: Gen-4.5 brilla en continuidad de personajes, dirección de cámara y flujos creativos por nodos.',
  pros: [
    'Control cinematográfico de cámara y continuidad de personajes/escenas.',
    'Flujos por nodos y herramientas VFX pensadas para creadores y estudios.',
    'Interfaz muy madura para edición y postproducción con IA.'
  ],
  cons: [
    'Los créditos iniciales gratuitos se agotan con pocas pruebas.',
    'Planes avanzados más costosos que alternativas de entrada.'
  ],
  url: 'https://runwayml.com'
},
{
  id: 'elevenlabs',
  rank: null,
  rank3d: null,
  isMultiModel: false,
  name: 'ElevenLabs',
  company: 'ElevenLabs',
  domain: 'elevenlabs.io',
  monogram: '11',
  brandColor: '#b45309',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Web y API (doblaje, clonación y agentes de voz)',
  openRouterPrefixes: [],
  model: 'v4 + Scribe v3 + SFX v3',
  lineup: ['Voz v4', 'Scribe v3', 'SFX v3'],
  subModels: 'Voz emocional v4, transcripción Scribe v3 en 100+ idiomas y efectos SFX v3',
  contextText: 'Voz + STT + SFX',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Voz + SFX + STT',
  lmArena: null,
  lmArenaNote: 'Audio realista líder',
  rankBadge: 'Voz #1',
  releaseDate: '9 Nov 2026',
  category: 'Video y Audio',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / Starter $5 / Creator $22',
  summary: 'Líder en locución y clonación de voz ultra natural (v4), transcripción multilingüe precisa (Scribe v3) y generación de efectos de sonido (SFX v3).',
  pros: [
    'Voces en español e inglés con entonación, pausas y emoción indistinguibles de un humano.',
    'Suite completa: síntesis de voz v4, clonación, Scribe v3 y efectos SFX v3.',
    'Plan Starter muy accesible desde $5/mes.'
  ],
  cons: [
    'Licencia comercial y clonación avanzada requieren plan de pago.',
    'Proyectos extensos consumen caracteres con rapidez.'
  ],
  url: 'https://elevenlabs.io'
},
{
  id: 'suno',
  rank: null,
  rank3d: null,
  isMultiModel: false,
  name: 'Suno',
  company: 'Suno',
  domain: 'suno.com',
  monogram: 'SN',
  brandColor: '#ca8a04',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Web y app móvil',
  openRouterPrefixes: [],
  model: 'Suno v5 + Visuals',
  lineup: ['Suno v5', 'Suno Visuals', 'Stems Studio'],
  subModels: 'Canciones completas con voz, separación de stems, Studio y videoclips Visuals',
  contextText: 'Música + Visuals',
  aaIndex: null,
  aaExact: null,
  aaDetail: 'Música + Visuals',
  lmArena: null,
  lmArenaNote: 'Canciones y videoclips',
  rankBadge: 'Música #1',
  extraBadge: 'Visuals',
  releaseDate: '17 Nov 2026',
  category: 'Video y Audio',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / Pro $10 / Premier $30',
  summary: 'Compone canciones completas con letra, instrumentos y voces con calidad de estudio en v5, ahora acompañado de Visuals para crear videoclips al instante.',
  pros: [
    'Calidad musical impresionante en múltiples géneros con voces muy convincentes.',
    'Suno Visuals genera videoclips y lyric videos directo desde tus temas.',
    'Separación de pistas (stems) y controles finos de producción.'
  ],
  cons: [
    'Los derechos de uso comercial requieren suscripción Pro ($10) o Premier.',
    'En horario pico la cola gratuita puede tardar más.'
  ],
  url: 'https://suno.com'
},

// =========================================================================
// 3D Y BLENDER (4 PLATAFORMAS CON PODIO PROPIO)
// =========================================================================
{
  id: 'meshy',
  rank: null,
  rank3d: 1,
  isMultiModel: false,
  name: 'Meshy',
  company: 'Meshy',
  domain: 'meshy.ai',
  monogram: 'MS',
  brandColor: '#ea580c',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Web + Addon oficial para Blender / Unity y servidor MCP',
  openRouterPrefixes: [],
  model: 'Meshy 7 + N1 Texture',
  lineup: ['Meshy 7', 'N1 Texture PBR 4K', 'Auto-Rigging'],
  subModels: 'Mallas watertight, PBR 4K nativo (N1 Texture), Auto-Rigging y exportación directa a Blender',
  formats3d: '.blend, .fbx, .glb, .obj',
  contextText: 'PBR 4K + .blend',
  aaIndex: null,
  aaExact: null,
  aaDetail: '#1 3D · Blender',
  lmArena: null,
  lmArenaNote: '.blend, .fbx, .glb, .obj',
  rankBadge: '🥇 #1 3D',
  extraBadge: 'N1 PBR + .blend',
  releaseDate: 'Nov 2026',
  category: '3D y Blender',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / Pro $20',
  summary: 'Plataforma 3D más completa para Blender y videojuegos: crea modelos detallados, texturas PBR 4K nativas (N1), auto-rigging y descarga directa en .blend.',
  pros: [
    '#1 para flujo integral en Blender con exportación nativa en .blend, .fbx, .glb y .obj.',
    'Texturizado PBR 4K N1 Texture y Auto-Rigging listo para animar.',
    'Mallas limpias y cerradas aptas tanto para escenas 3D como impresión.'
  ],
  cons: [
    'Los assets privados y generación prioritaria requieren plan Pro ($20/mes).',
    'Personajes principales muy complejos aún agradecen retoque manual en Blender.'
  ],
  url: 'https://www.meshy.ai'
},
{
  id: 'hyper3d',
  rank: null,
  rank3d: 2,
  isMultiModel: false,
  name: 'Hyper3D (Rodin)',
  company: 'Deemos',
  domain: 'hyper3d.ai',
  monogram: 'RD',
  brandColor: '#f97316',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Web + puente directo a Blender y Maya',
  openRouterPrefixes: [],
  model: 'Rodin Gen-2.5 + Prompt Rig',
  lineup: ['Rodin Gen-2.5', 'Prompt Rig', 'Quads Clean'],
  subModels: 'Topología limpia en quads, puente directo a Blender/Maya y rigging por texto',
  formats3d: '.fbx, .glb, .obj, .stl',
  contextText: 'Quads + Prompt Rig',
  aaIndex: null,
  aaExact: null,
  aaDetail: '#2 3D · Quads',
  lmArena: null,
  lmArenaNote: '.fbx, .glb, .obj, .stl',
  rankBadge: '🥈 #2 3D',
  extraBadge: 'Prompt Rig',
  releaseDate: 'Nov 2026',
  category: '3D y Blender',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 créditos / planes desde $24',
  summary: 'Fidelidad geométrica sobresaliente a partir de texto o referencias multivista, con topología limpia en quads y rigging guiado por prompt.',
  pros: [
    'Excelente topología en quads y mapas UV limpios para editar en Blender.',
    'Prompt Rig facilita preparar esqueletos para animación con instrucciones simples.',
    'Exportación versátil en .fbx, .glb, .obj y .stl para impresión 3D.'
  ],
  cons: [
    'Suscripción algo más elevada (desde $24/mes) que otras opciones 3D.',
    'Tiempos de generación ligeramente mayores en alta resolución.'
  ],
  url: 'https://hyper3d.ai'
},
{
  id: 'tripo',
  rank: null,
  rank3d: 3,
  isMultiModel: false,
  name: 'Tripo AI',
  company: 'VAST',
  domain: 'tripo3d.ai',
  monogram: 'TR',
  brandColor: '#fb923c',
  logoType: 'favicon',
  desktopApp: false,
  desktopNote: 'Web + plugin Blender + API ultrarrápida',
  openRouterPrefixes: [],
  model: 'Tripo v3.0 Ultra',
  lineup: ['Tripo v3.0 Ultra', 'Auto-Retopo', 'Imagen→3D'],
  subModels: 'Generación ultrarrápida, bordes nítidos y conversión imagen→3D lista para motores',
  formats3d: '.fbx, .glb, .obj, .usdz',
  contextText: 'Generación Veloz',
  aaIndex: null,
  aaExact: null,
  aaDetail: '#3 3D · Veloz',
  lmArena: null,
  lmArenaNote: '.fbx, .glb, .obj, .usdz',
  rankBadge: '🥉 #3 3D',
  releaseDate: 'Nov 2026',
  category: '3D y Blender',
  pricingType: 'Freemium',
  priceTags: ['Freemium'],
  priceText: '$0 / Pro $19.90',
  summary: 'Brilla por su rapidez y bordes limpios en generación texto/imagen a 3D, ideal para prototipar props y entornos para Blender, Unity y Unreal.',
  pros: [
    'Velocidad sobresaliente para iterar múltiples variaciones 3D en minutos.',
    'Bordes bien definidos y topología ordenada lista para motores 3D.',
    'Soporta .fbx, .glb, .obj y .usdz.'
  ],
  cons: [
    'En detalle orgánico fino multivista Hyper3D suele ofrecer mayor precisión.',
    'El modo Ultra consume créditos de pago.'
  ],
  url: 'https://www.tripo3d.ai'
},
{
  id: 'hunyuan3d',
  rank: null,
  rank3d: 4,
  isMultiModel: false,
  name: 'Hunyuan3D',
  company: 'Tencent',
  domain: '3d.hunyuan.tencent.com',
  monogram: 'HY',
  brandColor: '#10b981',
  logoType: 'favicon',
  desktopApp: true,
  desktopNote: 'Open-Weight ejecutable en local (GPU + ComfyUI + Blender)',
  openRouterPrefixes: [],
  model: 'Hunyuan 3D 3.0 / 3.5',
  lineup: ['Hunyuan 3D 3.5', 'ComfyUI Nodos', 'Open-Weight Local'],
  subModels: 'Alta densidad geométrica, PBR avanzado y familia open-weight para correr en local/ComfyUI',
  formats3d: '.glb, .obj, .fbx',
  contextText: 'Local GPU / Web',
  aaIndex: null,
  aaExact: null,
  aaDetail: '#4 3D · Open Source',
  lmArena: null,
  lmArenaNote: '.glb, .obj, .fbx · Local',
  rankBadge: '#4 3D',
  extraBadge: 'Open Source',
  releaseDate: 'Nov 2026',
  category: '3D y Blender',
  pricingType: 'Open Source',
  priceTags: ['Open Source', 'Freemium', 'Gratis'],
  priceText: 'Portal gratis con créditos · Open-Weight local',
  summary: 'Alternativa líder de ecosistema abierto para 3D: combina gran detalle geométrico y texturas PBR con opciones para ejecutar modelos open-weight en local junto a ComfyUI y Blender.',
  pros: [
    'Gran detalle de malla y texturas PBR con créditos gratuitos en su portal.',
    'Ecosistema open-weight que permite correr versiones locales sin cuotas mensuales.',
    'Se integra muy bien con ComfyUI y flujos de importación en Blender (.glb, .obj, .fbx).'
  ],
  cons: [
    'Ejecutarlo en local exige una GPU dedicada con buena cantidad de VRAM.',
    'El portal web puede variar en velocidad según la demanda.'
  ],
  url: 'https://3d.hunyuan.tencent.com'
}


];

// Recomendador Rápido (los tokens {{id}} se reemplazan en vivo con el último modelo)
const RECOMMENDATIONS = [
{
id: 'reasoning',
label: '🧠 Razonamiento y todo uso',
ids: ['claude', 'chatgpt', 'gemini', 'muse'],
explanationTemplate: 'El Top 4 actual: {{claude}}, {{chatgpt}}, {{gemini}} y {{muse}}.'
},
{
id: 'coding',
label: '💻 Programar / Código',
ids: ['claude', 'cursor', 'github-copilot', 'chatgpt'],
explanationTemplate: '{{claude}} lidera arquitectura y código agéntico; {{cursor}} y {{github-copilot}} dominan en el editor, y {{chatgpt}} complementa cualquier stack.'
},
{
id: 'research',
label: '🔎 Investigar y estudiar',
ids: ['perplexity', 'notebooklm', 'gemini', 'claude'],
explanationTemplate: '{{perplexity}} investiga en internet con citas verificables, {{notebooklm}} estudia tus propios PDFs sin inventar datos, y {{gemini}} + {{claude}} manejan contextos enormes.'
},
{
id: 'images',
label: '🎨 Imágenes y diseño',
ids: ['midjourney', 'ideogram', 'chatgpt', 'gemini'],
explanationTemplate: '{{midjourney}} lidera estética y fotografía, {{ideogram}} domina tipografía y SVG editables, y {{chatgpt}} / {{gemini}} resuelven ediciones rápidas en el chat.'
},
{
id: 'video-audio',
label: '🎬 Video y audio',
ids: ['kling', 'runway', 'elevenlabs', 'suno'],
explanationTemplate: '{{kling}} y {{runway}} lideran en video; {{elevenlabs}} en voz/efectos y {{suno}} en música.'
},
{
id: '3d-blender',
label: '🧊 Modelar en 3D / Blender',
ids: ['meshy', 'hyper3d', 'tripo', 'hunyuan3d'],
explanationTemplate: '{{meshy}}, {{hyper3d}}, {{tripo}} y {{hunyuan3d}}. Combínalas con Blender (en la subsección de Herramientas) + {{claude}} o {{github-copilot}} para scripts Python (bpy) y MCP.'
},
{
id: 'windows-office',
label: '🏢 Windows / Office',
ids: ['ms-copilot', 'chatgpt', 'notebooklm'],
explanationTemplate: '{{ms-copilot}} vive de forma nativa en Windows 11, Word, Excel y Teams; {{chatgpt}} y {{notebooklm}} potencian análisis, reportes y presentaciones.'
}
];

const CATEGORIES = [
{ id: 'Todas', label: 'Todas', icon: '🌐', activeCls: 'active-cyan' },
{ id: 'Asistentes', label: 'Asistentes', icon: '💬', activeCls: 'active-cyan' },
{ id: 'Investigación', label: 'Investigación', icon: '🔬', activeCls: 'active-violet' },
{ id: 'Programación', label: 'Programación', icon: '💻', activeCls: 'active-emerald' },
{ id: 'Imágenes', label: 'Imágenes', icon: '🎨', activeCls: 'active-pink' },
{ id: 'Video y Audio', label: 'Video y Audio', icon: '🎬', activeCls: 'active-amber' },
{ id: '3D y Blender', label: '3D y Blender', icon: '🧊', activeCls: 'active-orange' }
];

const PRICE_FILTERS = ['Todos', 'Gratis', 'Freemium', 'De pago', 'Open Source'];

const CAT_CLASS_MAP = {
'Asistentes': { card: 'cat-asistentes', badge: 'badge-cat-asistentes', accent: 'cyan' },
'Investigación': { card: 'cat-investigacion', badge: 'badge-cat-investigacion', accent: 'violet' },
'Programación': { card: 'cat-programacion', badge: 'badge-cat-programacion', accent: 'emerald' },
'Imágenes': { card: 'cat-imagenes', badge: 'badge-cat-imagenes', accent: 'pink' },
'Video y Audio': { card: 'cat-video', badge: 'badge-cat-video', accent: 'amber' },
'3D y Blender': { card: 'cat-3d', badge: 'badge-cat-3d', accent: 'orange' }
};

const ACCESS_CLASS_MAP = {
'Gratis': 'badge-access-gratis',
'Freemium': 'badge-access-freemium',
'De pago': 'badge-access-pago',
'Open Source': 'badge-access-open'
};

// Mapeo de laboratorios para el Radar de Lanzamientos (Muse y Meta AI separados)
const OPENROUTER_LABS = [
{ prefixes: ['anthropic/'], label: 'Anthropic (Claude)', toolIds: ['claude'] },
{ prefixes: ['openai/'], label: 'OpenAI (ChatGPT)', toolIds: ['chatgpt'] },
{ prefixes: ['google/'], label: 'Google (Gemini)', toolIds: ['gemini'] },
{ prefixes: ['meta/'], label: 'Meta (Muse)', toolIds: ['muse'] },
{ prefixes: ['meta-llama/'], label: 'Meta (Llama / Meta AI)', toolIds: ['meta-ai'] },
{ prefixes: ['moonshotai/'], label: 'Moonshot AI (Kimi)', toolIds: ['kimi'] },
{ prefixes: ['qwen/'], label: 'Alibaba (Qwen)', toolIds: ['qwen'] },
{ prefixes: ['x-ai/'], label: 'xAI (Grok)', toolIds: ['grok'] },
{ prefixes: ['deepseek/'], label: 'DeepSeek', toolIds: ['deepseek'] },
{ prefixes: ['mistralai/'], label: 'Mistral AI (Mistral Vibe)', toolIds: ['lechat'] },
{ prefixes: ['perplexity/'], label: 'Perplexity', toolIds: ['perplexity'] },
{ prefixes: ['microsoft/'], label: 'Microsoft (MAI / Phi)', toolIds: ['ms-copilot'] }
];

window.IATLAS_DATA = {
APP_VERSION: APP_VERSION,
APP_RELEASE_NAME: APP_RELEASE_NAME,
DATA_SNAPSHOT_LABEL: DATA_SNAPSHOT_LABEL,
DEFAULT_PLATFORMS: DEFAULT_PLATFORMS,
RECOMMENDATIONS: RECOMMENDATIONS,
CATEGORIES: CATEGORIES,
PRICE_FILTERS: PRICE_FILTERS,
CAT_CLASS_MAP: CAT_CLASS_MAP,
ACCESS_CLASS_MAP: ACCESS_CLASS_MAP,
OPENROUTER_LABS: OPENROUTER_LABS
};
})();
