/** DREAMSCAPE on-device LLM runtime. Model weights are downloaded once and cached by WebLLM in this browser profile. */
(() => {
  'use strict';
  const PACKAGE_URL = 'https://esm.sh/@mlc-ai/web-llm@0.2.87';
  const MODELS = {
    'Qwen3-1.7B-q4f16_1-MLC': { label: 'Qwen3 1.7B · рекомендована для POCO (≈2 ГБ GPU-памяти)', tier: 'balanced' },
    'Qwen3-0.6B-q4f16_1-MLC': { label: 'Qwen3 0.6B · облегчённая / резервная', tier: 'light' }
  };
  let modulePromise = null;
  let engine = null;
  let activeModel = '';
  let loading = null;

  function supportedModels() { return Object.keys(MODELS).map(id => ({ id, ...MODELS[id] })); }
  function capability() {
    const gpu = !!navigator.gpu;
    const secure = window.isSecureContext;
    return { webgpu: gpu, secure, userAgent: navigator.userAgent, storage: !!navigator.storage?.estimate };
  }
  async function getModule() {
    if (!modulePromise) modulePromise = import(PACKAGE_URL).catch(err => { modulePromise = null; throw new Error('Не удалось загрузить WebLLM runtime: ' + err.message); });
    return modulePromise;
  }
  async function load(modelId, onProgress) {
    modelId = MODELS[modelId] ? modelId : 'Qwen3-1.7B-q4f16_1-MLC';
    if (!capability().secure) throw new Error('Для WebGPU нужен HTTPS или localhost. Открой STELLAR через защищённое соединение.');
    if (!navigator.gpu) throw new Error('В этом браузере WebGPU недоступен. Обнови Chrome и проверь поддержку WebGPU на устройстве.');
    const adapter = await navigator.gpu.requestAdapter();
    if (!adapter) throw new Error('WebGPU обнаружен, но браузер не смог получить GPU-адаптер. Это может быть ограничение драйвера Android.');
    if (engine && activeModel === modelId) return engine;
    if (loading) { await loading; if (engine && activeModel === modelId) return engine; }
    loading = (async () => {
      if (engine) { try { await engine.unload(); } catch (_) {} engine = null; activeModel = ''; }
      const webllm = await getModule();
      const next = await webllm.CreateMLCEngine(modelId, {
        initProgressCallback: report => { if (typeof onProgress === 'function') onProgress(report); },
        logLevel: 'WARN'
      });
      engine = next; activeModel = modelId;
      return engine;
    })();
    try { return await loading; } finally { loading = null; }
  }
  async function generate({ model, system, prompt, onProgress, onToken } = {}) {
    const llm = await load(model, onProgress);
    const result = await llm.chat.completions.create({
      messages: [ { role: 'system', content: system || '' }, { role: 'user', content: typeof prompt === 'string' ? prompt : JSON.stringify(prompt) } ],
      temperature: 0.15,
      max_tokens: 5000,
      response_format: { type: 'json_object' }
    });
    const content = result?.choices?.[0]?.message?.content;
    if (!content) throw new Error('Локальная модель вернула пустой ответ.');
    if (typeof onToken === 'function') onToken(content);
    return content;
  }
  async function unload() {
    if (loading) await loading;
    if (engine) { await engine.unload(); engine = null; activeModel = ''; }
  }
  async function storageEstimate() {
    try { return await navigator.storage?.estimate?.() || null; } catch (_) { return null; }
  }
  window.DREAMSCAPE_LOCAL_AI = { supportedModels, capability, load, generate, unload, storageEstimate, get activeModel() { return activeModel; }, get isLoaded() { return !!engine; } };
})();
