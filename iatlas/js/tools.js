/**
 * =========================================================================
 * IATLAS v1.2 · SUBSECCIÓN INDEPENDIENTE: HERRAMIENTAS POTENCIADAS POR IA
 * Software de escritorio y entornos que INTEGRAN o CONSUMEN las 25 IAs
 * principales (mediante addons, plugins, APIs locales o servidores MCP).
 * Se muestran en una subsección visualmente separada del catálogo de IAs.
 * =========================================================================
 */
(function () {
'use strict';

const TOOL_CATEGORIES = [
{ id: 'all', label: 'Todas', icon: '🧰' },
{ id: '3D y Arte', label: '3D y Arte', icon: '🧊' },
{ id: 'Desarrollo', label: 'IDEs y Local', icon: '💻' },
{ id: 'Video y Diseño', label: 'Video y Diseño', icon: '🎬' },
{ id: 'Conocimiento', label: 'Conocimiento', icon: '📚' }
];

const AI_TOOLS = [
{
id: 'tool_blender',
name: 'Blender',
emoji: '🧊',
category: '3D y Arte',
typeLabel: 'Suite 3D Open-Source',
domain: 'blender.org',
url: 'https://www.blender.org',
desc: 'Modelado, escultura, rigging, shaders y render. Se potencia con IA importando mallas PBR en segundos y automatizando escenas o scripts Python (bpy) por lenguaje natural.',
connection: 'Addons oficiales (Meshy/Tripo/Rodin) + Blender MCP + Import .blend/.glb/.fbx',
aiLinks: ['meshy', 'hyper3d', 'tripo', 'hunyuan3d', 'claude', 'chatgpt', 'github-copilot']
},
{
id: 'tool_vscode',
name: 'VS Code',
emoji: '💻',
category: 'Desarrollo',
typeLabel: 'IDE Universal',
domain: 'code.visualstudio.com',
url: 'https://code.visualstudio.com',
desc: 'Editor principal de código que se convierte en un centro agéntico multi-modelo mediante GitHub Copilot, extensiones de agentes y servidores MCP locales.',
connection: 'GitHub Copilot + Extensiones de Agentes + Servidores MCP',
aiLinks: ['github-copilot', 'claude', 'gemini', 'chatgpt', 'deepseek']
},
{
id: 'tool_antigravity',
name: 'Google Antigravity',
emoji: '🚀',
category: 'Desarrollo',
typeLabel: 'Entorno Agéntico',
domain: 'antigravity.google',
url: 'https://antigravity.google',
desc: 'Espacio de desarrollo guiado por agentes que edita múltiples archivos, ejecuta terminal, prueba en navegador y comparte conectores MCP (GitHub, Firebase, Cloud).',
connection: 'Orquestación nativa + mcp_config.json + Terminal y Browser',
aiLinks: ['gemini', 'claude', 'chatgpt']
},
{
id: 'tool_lmstudio',
name: 'LM Studio / Ollama',
emoji: '🖥️',
category: 'Desarrollo',
typeLabel: 'Ejecutor Local GPU',
domain: 'lmstudio.ai',
url: 'https://lmstudio.ai',
desc: 'Software de escritorio gratuito para descargar y ejecutar modelos open-weight directo en tu GPU local (sin internet ni suscripciones) exponiendo una API compatible con OpenAI.',
connection: 'Pesos locales GGUF/MLX + API localhost para VS Code, Cursor y Obsidian',
aiLinks: ['deepseek', 'qwen', 'lechat', 'muse', 'meta-ai']
},
{
id: 'tool_comfyui',
name: 'ComfyUI',
emoji: '🕸️',
category: '3D y Arte',
typeLabel: 'Motor Nodal Local',
domain: 'comfy.org',
url: 'https://www.comfy.org',
desc: 'Interfaz visual por nodos para encadenar modelos locales de imagen, video, upscaling y mallas 3D (como Hunyuan3D) aprovechando al máximo tu tarjeta gráfica.',
connection: 'Nodos locales CUDA + Checkpoints Open-Weight + Hunyuan3D Bridge',
aiLinks: ['hunyuan3d', 'qwen', 'deepseek']
},
{
id: 'tool_krita',
name: 'Krita + AI Diffusion',
emoji: '🎨',
category: '3D y Arte',
typeLabel: 'Ilustración Digital',
domain: 'krita.org',
url: 'https://krita.org',
desc: 'Software gratuito de pintura digital que con el plugin AI Diffusion genera, rellena y refina bocetos en tiempo real sobre tus capas usando ComfyUI local o nube.',
connection: 'Plugin Krita AI Diffusion conectado a ComfyUI + Concept Art 2D',
aiLinks: ['midjourney', 'ideogram', 'hunyuan3d']
},
{
id: 'tool_engines',
name: 'Unreal Engine / Unity',
emoji: '🎮',
category: '3D y Arte',
typeLabel: 'Motores de Juegos 3D',
domain: 'unrealengine.com',
url: 'https://www.unrealengine.com',
desc: 'Motores de videojuegos y mundos 3D acelerados con importación directa de assets texturizados PBR, auto-rigging y asistentes de programación C++ / C#.',
connection: 'Plugins Meshy/Tripo/Rodin + Asistentes de código + MCP',
aiLinks: ['meshy', 'hyper3d', 'tripo', 'claude', 'chatgpt', 'github-copilot']
},
{
id: 'tool_davinci',
name: 'DaVinci Resolve',
emoji: '🎬',
category: 'Video y Diseño',
typeLabel: 'Edición, Color y Audio',
domain: 'blackmagicdesign.com',
url: 'https://www.blackmagicdesign.com/products/davinciresolve',
desc: 'Suite profesional de montaje con DaVinci Neural Engine (máscaras mágicas, aislamiento de voz y transcripción) potenciada con tomas de video, voces y música IA.',
connection: 'Neural Engine nativo + Clips 4K de Kling/Runway + Voces y SFX IA',
aiLinks: ['kling', 'runway', 'elevenlabs', 'suno']
},
{
id: 'tool_figma',
name: 'Figma',
emoji: '📐',
category: 'Video y Diseño',
typeLabel: 'Diseño UI / UX',
domain: 'figma.com',
url: 'https://www.figma.com',
desc: 'Diseño de interfaces y prototipos con Figma AI y conexión directa mediante servidor MCP para pasar diseños limpios a código en segundos.',
connection: 'Figma AI nativo + Figma MCP hacia Claude, Cursor y VS Code',
aiLinks: ['claude', 'gemini', 'chatgpt', 'ideogram', 'cursor']
},
{
id: 'tool_knowledge',
name: 'Obsidian / Notion',
emoji: '📚',
category: 'Conocimiento',
typeLabel: 'Segundo Cerebro y Notas',
domain: 'obsidian.md',
url: 'https://obsidian.md',
desc: 'Bases de conocimiento, apuntes de ingeniería y documentación conectadas a IAs para resumir PDFs, cruzar ideas y consultar tus notas personales.',
connection: 'Plugins Copilot / Ollama local / MCP / Importación desde Gemini Notebook',
aiLinks: ['claude', 'gemini', 'chatgpt', 'perplexity', 'notebooklm']
}
];

// Flujos recomendados (los pasos tipo 'ai' leen el nombre y modelo vivo desde data.js)
const WORKFLOWS = [
{
id: 'wf_3d_blender',
title: '🧊 Asset 3D listo para Blender',
desc: 'Del arte conceptual 2D a una malla PBR con rigging y scripts Python dentro de tu escena.',
steps: [
{ refType: 'ai', refId: 'midjourney', role: 'Concepto 2D' },
{ refType: 'ai', refId: 'meshy', role: 'Malla PBR' },
{ refType: 'tool', refId: 'tool_blender', role: 'Retopo y Render' },
{ refType: 'ai', refId: 'claude', role: 'Scripts bpy / MCP' }
]
},
{
id: 'wf_webapp',
title: '💻 Web App moderna en GitHub Pages',
desc: 'Arquitectura, diseño visual y desarrollo agéntico multi-archivo sin fricción.',
steps: [
{ refType: 'ai', refId: 'claude', role: 'Arquitectura' },
{ refType: 'tool', refId: 'tool_figma', role: 'UI / Diseño' },
{ refType: 'tool', refId: 'tool_vscode', role: 'Código + Copilot' },
{ refType: 'tool', refId: 'tool_antigravity', role: 'Agentes MCP' }
]
},
{
id: 'wf_video_pro',
title: '🎬 Video corto con voz y soundtrack',
desc: 'Guion, escenas 4K generativas, locución realista y montaje final profesional.',
steps: [
{ refType: 'ai', refId: 'chatgpt', role: 'Guion' },
{ refType: 'ai', refId: 'kling', role: 'Tomas 4K' },
{ refType: 'ai', refId: 'elevenlabs', role: 'Voz + SFX' },
{ refType: 'ai', refId: 'suno', role: 'Música' },
{ refType: 'tool', refId: 'tool_davinci', role: 'Montaje' }
]
},
{
id: 'wf_local_gpu',
title: '🔒 Laboratorio 100% Local en tu GPU',
desc: 'Privacidad total y cero cuotas mensuales combinando LLMs abiertos, nodos y 3D offline.',
steps: [
{ refType: 'ai', refId: 'deepseek', role: 'Modelo Abierto' },
{ refType: 'tool', refId: 'tool_lmstudio', role: 'Servidor Local' },
{ refType: 'tool', refId: 'tool_comfyui', role: 'Nodos + 3D' },
{ refType: 'tool', refId: 'tool_blender', role: 'Edición Final' }
]
}
];

window.IATLAS_TOOLS = {
TOOL_CATEGORIES: TOOL_CATEGORIES,
AI_TOOLS: AI_TOOLS,
WORKFLOWS: WORKFLOWS
};
})();
