window.S = window.S || {};
S.modules = S.modules || {};
S.modules.stella = (() => {
  const PRESETS = [
    'Какие мотивы повторяются чаще всего?',
    'Какие персонажи связаны с тревогой?',
    'Есть ли эволюция локаций со временем?',
    'Суммируй последние 5 снов кратко',
    'Какие теги чаще всего встречаются вместе?',
    'Сравни выбранные сны: общие мотивы, различия, персонажи, локации и эмоциональный фон.',
    'Проанализируй динамику индексов по периодам и укажи ограничения выборки.',
    'Найди повторяющиеся сюжетные структуры и покажи конкретные записи, где они встречаются.'
  ];

  function render(el) {
    const { esc } = S.utils;
    const s = S.store.data().settings || {};
    const chats = S.store.data().stellaChats || [];
    const dreams = S.store.data().dreams || [];
    el.innerHTML = `
      <div class="view-head"><div>
        <div class="view-title">Stella AI</div>
        <div class="view-sub">Единый AI-доступ к MindCorpus: сны, исследования, заметки, события, мультимедиа и история диалогов. По умолчанию ответы формируются локально; если настроен внешний endpoint, выбранные фрагменты корпуса отправляются на этот сервер.</div><button class="btn btn-sm" onclick="S.router.navigate('mindcorpus')">Открыть MindCorpus</button>
      </div></div>
      <div class="card" style="margin-bottom:12px">
        <div class="form-row"><label>Endpoint</label>
          <input id="stEp" value="${esc(s.stellaEndpoint || '')}" placeholder="http://127.0.0.1:1234/v1/chat/completions"></div>
        <div class="form-grid">
          <div class="form-row"><label>Model</label><input id="stModel" value="${esc(s.stellaModel || '')}"></div>
          <div class="form-row"><label>API Key</label><input id="stKey" type="password" placeholder="если нужен"></div>
        </div>
        <div class="form-row"><label>Embeddings endpoint (опционально)</label>
          <input id="stEmb" value="${esc(s.embeddingsEndpoint || '')}" placeholder="http://127.0.0.1:1234/v1/embeddings"></div>
        <p class="view-sub">HTTPS-сайт + HTTP localhost = mixed content (браузер блокирует). Нужен localhost-хостинг приложения или HTTPS к модели. CORS должен разрешать твой origin.</p>
        <button class="btn" onclick="S.modules.stella.saveCfg()">Сохранить</button>
      </div>
      <div class="card" style="margin-bottom:12px;border:1px solid var(--accent,#8b7cf6)">
        <div class="card-h">DREAMSCAPE · Встроенный локальный AI</div>
        <p class="view-sub">AI запускается прямо в браузере телефона через WebGPU. Ollama, сервер и API-ключ не нужны. Текст сна обрабатывается на устройстве; веса модели загружаются один раз и сохраняются в кэше браузера. Для первого запуска нужен интернет.</p>
        <div class="form-row"><label>Локальная модель</label><select id="dsLocalModel"><option value="Qwen3-1.7B-q4f16_1-MLC" ${((s.dreamscapeAIModel||'Qwen3-1.7B-q4f16_1-MLC')==='Qwen3-1.7B-q4f16_1-MLC')?'selected':''}>Qwen3 1.7B · рекомендуемая</option><option value="Qwen3-0.6B-q4f16_1-MLC" ${(s.dreamscapeAIModel==='Qwen3-0.6B-q4f16_1-MLC')?'selected':''}>Qwen3 0.6B · облегчённая</option></select></div>
        <div class="form-row"><label>Системный промпт DREAMSCAPE</label><textarea id="dsLocalSystemPrompt" rows="12" style="min-height:220px">${esc(s.dreamscapeAISystemPrompt || window.S?.DREAMSCAPE_SYSTEM_PROMPT || '')}</textarea><p class="view-sub">Постоянная роль модели: достоверность реконструкции, пространственный анализ, сцены, события, режимы Faithful / Creative / Spatial / Exploration / Memory и строгий JSON. Можно редактировать.</p></div>
        <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-primary" onclick="S.modules.stella.saveDreamscapeCfg()">Сохранить настройки</button><button class="btn" onclick="S.modules.stella.testDreamscapeLocal()">Проверить WebGPU</button><button class="btn" onclick="S.modules.stella.loadDreamscapeLocalAI()">Загрузить модель</button><button class="btn" onclick="S.modules.stella.unloadDreamscapeLocalAI()">Выгрузить из памяти</button><button class="btn" onclick="S.modules.stella.resetDreamscapePrompt()">Сбросить промпт</button></div>
        <p class="view-sub" id="dsLocalStatus" style="margin-top:10px">Для первого запуска потребуется интернет и ориентировочно 2–3 ГБ свободного места для модели и служебных данных. После загрузки веса кэшируются в браузере; офлайн-запуск возможен, если браузер сохранил кэш модели и runtime.</p>
      </div>
      <div class="card" style="margin-bottom:12px">
        <div class="card-h">Пресеты</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px">
          ${PRESETS.map((p,i)=>`<button class="btn btn-sm" onclick="S.modules.stella.usePreset(${i})">${esc(p)}</button>`).join('')}
        </div>
        <div class="form-row" style="margin-top:12px"><label>Или разбор конкретного сна</label>
          <select id="stDream"><option value="">—</option>${dreams.map(d=>`<option value="${d.id}">${esc((d.date||'')+' · '+(d.title||'').slice(0,40))}</option>`).join('')}</select>
        </div>
        <button class="btn btn-sm" onclick="S.modules.stella.explainDream()">Объясни этот сон</button>
        <div class="form-row" style="margin-top:14px"><label>Сравнение нескольких записей · выбери до 8 снов</label><select id="stDreams" multiple size="5" style="min-height:120px">${dreams.map(d=>`<option value="${esc(d.id)}">${esc((d.date||'')+' · '+(d.title||'Без названия').slice(0,55))}</option>`).join('')}</select><p class="view-sub">Выбранные записи гарантированно попадут в контекст анализа, даже если локальный поиск оценит их сходство невысоко.</p></div>
        <button class="btn btn-sm" onclick="S.modules.stella.compareSelected()">Сравнить выбранные сны</button>
      </div>
      <div class="card">
        <div class="form-row"><label>Вопрос</label><textarea id="stQ" rows="3"></textarea></div>
        <button class="btn btn-primary" onclick="S.modules.stella.ask()">Спросить</button>
        <div id="stOut" style="margin-top:14px"></div>
      </div>
      <div class="card" style="margin-top:12px">
        <div class="card-h">История · ${chats.length}</div>
        ${chats.slice(0,12).map(c=>`<div class="list-item" style="cursor:default"><p><b>Q:</b> ${esc(c.question)}</p><p class="view-sub">${esc((c.answer||'').slice(0,280))}</p></div>`).join('')||'<p class="view-sub">Пока пусто</p>'}
      </div>`;
  }

  function normalizeEndpoint(raw, kind) {
    let u = (raw || '').trim().replace(/\/$/, '');
    if (!u) return '';
    if (kind === 'emb') {
      if (!/\/v1\/embeddings$/i.test(u)) {
        if (/\/v1$/i.test(u)) u += '/embeddings';
        else u += '/v1/embeddings';
      }
      return u;
    }
    if (!/\/v1\/chat\/completions$/i.test(u)) {
      if (/\/v1$/i.test(u)) u += '/chat/completions';
      else if (/\/v1\/chat$/i.test(u)) u += '/completions';
      else u += '/v1/chat/completions';
    }
    return u;
  }

  function saveCfg() {
    const ep = normalizeEndpoint(document.getElementById('stEp').value, 'chat');
    const emb = normalizeEndpoint(document.getElementById('stEmb').value, 'emb');
    document.getElementById('stEp').value = ep;
    document.getElementById('stEmb').value = emb;
    S.store.updateData(data => {
      data.settings.stellaEndpoint = ep;
      data.settings.stellaModel = document.getElementById('stModel').value.trim();
      data.settings.embeddingsEndpoint = emb;
    });
    S.utils.toast('Сохранено');
  }

  function saveDreamscapeCfg() {
    const model=(document.getElementById('dsLocalModel')?.value||'Qwen3-1.7B-q4f16_1-MLC').trim();
    const systemPrompt=(document.getElementById('dsLocalSystemPrompt')?.value||'').trim();
    if(!model||!systemPrompt){S.utils.toast('Выбери модель и проверь системный промпт');return;}
    S.store.updateData(data=>{data.settings.dreamscapeAIProvider='webllm';data.settings.dreamscapeAIModel=model;data.settings.dreamscapeAISystemPrompt=systemPrompt;});
    S.utils.toast('Настройки локального DREAMSCAPE AI сохранены');
  }
  function resetDreamscapePrompt(){const el=document.getElementById('dsLocalSystemPrompt');if(el)el.value=window.S?.DREAMSCAPE_SYSTEM_PROMPT||'';S.utils.toast('Загружен исходный системный промпт');}
  async function testDreamscapeLocal(){
    const status=document.getElementById('dsLocalStatus');const api=window.DREAMSCAPE_LOCAL_AI;
    if(!api){if(status)status.textContent='AI-модуль загружается. Обнови страницу через несколько секунд.';return;}
    const c=api.capability();
    if(!c.secure){if(status)status.textContent='Нужен защищённый контекст: HTTPS или localhost.';return;}
    if(!c.webgpu){if(status)status.textContent='WebGPU не обнаружен в этом браузере. Попробуй актуальный Chrome для Android и проверь WebGPU.';return;}
    const adapter=await navigator.gpu.requestAdapter();if(!adapter){if(status)status.textContent='WebGPU API есть, но GPU-адаптер недоступен. Вероятно, ограничение драйвера или браузера Android.';return;}
    const estimate=await api.storageEstimate();const free=estimate?.quota&&estimate?.usage?Math.max(0,estimate.quota-estimate.usage):null;
    if(status)status.textContent='WebGPU доступен. Доступное хранилище браузера: '+(free==null?'не удалось определить':(free/1024/1024/1024).toFixed(1)+' ГБ')+'. Модель: '+(api.isLoaded?'уже загружена ('+api.activeModel+')':'ещё не загружена')+'. Совместимость конкретного GPU проверится при загрузке модели.';
  }
  async function loadDreamscapeLocalAI(){
    const status=document.getElementById('dsLocalStatus'),api=window.DREAMSCAPE_LOCAL_AI;
    if(!api){if(status)status.textContent='AI-модуль ещё загружается. Обнови страницу и повтори.';return;}
    const model=document.getElementById('dsLocalModel')?.value||'Qwen3-1.7B-q4f16_1-MLC';
    S.store.updateData(data=>{data.settings.dreamscapeAIProvider='webllm';data.settings.dreamscapeAIModel=model;});
    try{if(status)status.textContent='Подготовка локальной модели…';await api.load(model,r=>{if(status)status.textContent='Загрузка модели: '+(r?.text||'подготовка')+(Number.isFinite(r?.progress)?' · '+Math.round(r.progress*100)+'%':'');});if(status)status.textContent='Модель '+model+' загружена в память устройства. Можно открыть DREAMSCAPE и построить мир.';S.utils.toast('Локальная модель готова');}
    catch(e){if(status)status.textContent='Не удалось запустить модель: '+e.message+' Попробуй Qwen3 0.6B или другой браузер с WebGPU.';S.utils.toast('WebLLM: '+e.message);}
  }
  async function unloadDreamscapeLocalAI(){try{await window.DREAMSCAPE_LOCAL_AI?.unload();const status=document.getElementById('dsLocalStatus');if(status)status.textContent='Модель выгружена из оперативной памяти. Загруженные файлы останутся в кэше браузера.';S.utils.toast('Модель выгружена из памяти');}catch(e){S.utils.toast('Не удалось выгрузить модель: '+e.message);}}

  function usePreset(i) {
    document.getElementById('stQ').value = PRESETS[i] || '';
  }

  function explainDream() {
    const id = document.getElementById('stDream').value;
    const d = (S.store.data().dreams || []).find(x => x.id === id);
    if (!d) { S.utils.toast('Выбери сон'); return; }
    document.getElementById('stQ').value =
      `Разбери этот сон по мотивам, персонажам, эмоциям и возможным связям с другими записями архива.\n\nНазвание: ${d.title||''}\nДата: ${d.date||''}\nТекст: ${d.description||''}\nТеги: ${(d.tags||[]).join(', ')}\nПерсонажи: ${(d.characters||[]).join(', ')}\nЛокации: ${(d.locations||[]).join(', ')}`;
  }

  async function embedSearch(query, docs) {
    const embUrl = normalizeEndpoint(S.store.data().settings.embeddingsEndpoint || document.getElementById('stEmb')?.value, 'emb');
    const model = (S.store.data().settings.stellaModel || document.getElementById('stModel').value || '').trim();
    const key = document.getElementById('stKey').value.trim() || window._stellarKey;
    if (!embUrl || !model) return null;
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (key) headers.Authorization = 'Bearer ' + key;
      const inputs = [query, ...docs.map(d => d.text.slice(0, 500))];
      const resp = await fetch(embUrl, { method: 'POST', headers, body: JSON.stringify({ model, input: inputs }) });
      if (!resp.ok) return null;
      const data = await resp.json();
      const vecs = (data.data || []).map(x => x.embedding).filter(Boolean);
      if (vecs.length < 2) return null;
      const qv = vecs[0];
      const scored = docs.map((d, i) => {
        const v = vecs[i + 1];
        if (!v) return { ...d, score: 0 };
        let dot = 0, na = 0, nb = 0;
        for (let k = 0; k < qv.length; k++) { dot += qv[k] * v[k]; na += qv[k] * qv[k]; nb += v[k] * v[k]; }
        return { ...d, score: na && nb ? dot / Math.sqrt(na * nb) : 0 };
      });
      return scored.sort((a, b) => b.score - a.score);
    } catch (_) { return null; }
  }

  async function ask() {
    const q = document.getElementById('stQ').value.trim();
    const out = document.getElementById('stOut');
    if (!q) return;
    const { vectorize, cosine, esc } = S.utils;
    const dreams = S.store.data().dreams || [];
    const corpusRecords = S.memory?.corpus?.records?.() || dreams.map(d=>({id:d.id,sourceKey:'dream:'+d.id,sourceType:'dream',source:'Дневник снов',title:d.title,date:d.date,content:d.description,tags:d.tags||[],raw:d}));
    const docs = corpusRecords.map(r => ({
      d: r.sourceType==='dream' ? (r.raw||dreams.find(x=>String(x.id)===String(r.sourceId))||{id:r.sourceId||r.id,title:r.title,date:r.date,description:r.content,tags:r.tags||[],characters:[],locations:[]}) : ({id:r.id,title:r.title,date:r.date,description:r.content,tags:r.tags||[],characters:[],locations:[],_sourceType:r.sourceType,_sourceKey:r.sourceKey,_sourceLabel:r.source}),
      text: [r.title,r.content,r.source,(r.tags||[]).join(' '),(r.ai?.tags||[]).join(' '),r.ai?.summary||''].join(' ')
    }));

    let scored = await embedSearch(q, docs);
    let mode = 'embeddings';
    if (!scored) {
      mode = 'local-tf';
      const qv = vectorize(q);
      scored = docs.map(x => ({ ...x, score: cosine(qv, vectorize(x.text)) }))
        .filter(x => x.score > 0.03).sort((a, b) => b.score - a.score);
    }
    scored = scored.slice(0, 10);
    const selectedIds = Array.from(document.getElementById('stDreams')?.selectedOptions || []).slice(0,8).map(o=>o.value);
    const selectedDocs = docs.filter(x=>selectedIds.includes(x.d.id)||selectedIds.includes(x.d._sourceId));
    const orchestrated = S.ai?.orchestrator?.buildContext(q,{limit:8});
    const orchestratorDocs = (orchestrated?.records||[]).map(r=>({d:docs.find(x=>(x.d._sourceKey||('dream:'+x.d.id))===r.sourceKey)?.d,score:r.score,retrievalSource:'orchestrator'})).filter(x=>x.d);
    const candidateMerged = [...selectedDocs, ...scored.filter(x=>!selectedIds.includes(x.d.id)), ...orchestratorDocs.filter(x=>!selectedIds.includes(x.d.id))];
    const uniqueMerged=[...new Map(candidateMerged.map(x=>[String(x.d._sourceKey||('dream:'+x.d.id)),x])).values()].slice(0,14);
    const context = uniqueMerged.map((x, i) => {
      const sr=x.d._sourceType?null:S.analytics?.score?.dream(x.d);
      const axes=sr?sr.axes.filter(a=>a.score!=null).map(a=>`${a.short}: ${a.score}/100`).join(', '):'нет достаточных оценок';
      return `[${i + 1} · ID:${x.d._sourceKey||x.d.id}] ${x.d.date || '—'} · ${x.d.title || ''} · источник ${x.d._sourceLabel||'Дневник снов'} · индекс ${sr?.score ?? '—'}/100\nМетрики: ${axes}\nТекст: ${(x.d.description || '').slice(0, 700)}\nТеги: ${(x.d.tags||[]).join(', ')}\nПерсонажи: ${(x.d.characters||[]).join(', ')}\nЛокации: ${(x.d.locations||[]).join(', ')}`;
    }).join('\n\n');

    let endpoint = normalizeEndpoint(S.store.data().settings.stellaEndpoint || document.getElementById('stEp').value, 'chat');
    const model = (S.store.data().settings.stellaModel || document.getElementById('stModel').value || '').trim();
    const key = document.getElementById('stKey').value.trim();
    if (key) window._stellarKey = key;

    const merged=uniqueMerged;
    if (!endpoint || !model) {
      out.innerHTML = `<p class="view-sub">MindCorpus retrieval: ${mode} · источников ${merged.length}. Stella готовит локальный ответ…</p>`;
      try {
        if(!window.DREAMSCAPE_LOCAL_AI)throw new Error('Встроенный локальный AI ещё не загружен. Открой настройки Stella AI и проверь WebGPU.');
        const localRaw=await window.DREAMSCAPE_LOCAL_AI.generate({model:S.store.data().settings?.dreamscapeAIModel,system:'Ты Stella — приватный исследовательский ассистент STELLAR. Используй только переданные источники. Отделяй подтверждённые сведения от гипотез, не придумывай факты и цитаты, не ставь диагнозов и не утверждай причинность. Учитывай тип и происхождение источника. Возвращай JSON {answer,citations,uncertainties}; citations — массив точных source ID из переданного контекста.',prompt:JSON.stringify({question:q,sources:merged.map(x=>({id:x.d._sourceKey||('dream:'+x.d.id),type:x.d._sourceType||'dream',source:x.d._sourceLabel||'Дневник снов',date:x.d.date||'',title:x.d.title||'',content:(x.d.description||'').slice(0,1800),tags:x.d.tags||[]}))}),onProgress:p=>{out.innerHTML=`<p class="view-sub">Локальная модель загружается / отвечает: ${esc(p?.text||'обработка')}</p>`;}});
        const parsed=JSON.parse(String(localRaw).replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
        const citations=(parsed.citations||[]).map(id=>merged.find(x=>(x.d._sourceKey||('dream:'+x.d.id))===id)).filter(Boolean);
        const answer=String(parsed.answer||'Модель не сформировала ответ.');
        out.innerHTML=`<div class="card-h">Ответ · локальная модель · ${mode}</div><div style="white-space:pre-wrap;line-height:1.55">${esc(answer)}</div>${parsed.uncertainties?.length?`<div class="view-sub" style="margin-top:8px">Ограничения: ${esc(parsed.uncertainties.join('; '))}</div>`:''}<div class="card-h" style="margin-top:12px">Источники · ${citations.length}</div>${citations.map(x=>`<div class="list-item"><b>${esc(x.d.title||'Без названия')}</b><p class="view-sub">${esc(x.d._sourceLabel||'Дневник снов')} · ${esc(x.d.date||'')}</p></div>`).join('')||'<p class="view-sub">Модель не указала точные источники — проверь ответ по архиву.</p>'}`;
        S.store.updateData(d=>{d.stellaChats=d.stellaChats||[];d.stellaChats.unshift({id:'chat_'+Date.now().toString(36),question:q,answer,at:new Date().toISOString(),mode:'webllm-local+mindcorpus',provenance:merged.map(x=>({sourceId:x.d._sourceKey||('dream:'+x.d.id),sourceType:x.d._sourceType||'dream',date:x.d.date||null,relevance:Number.isFinite(x.score)?x.score:null})),citations:parsed.citations||[],uncertainties:parsed.uncertainties||[]});d.stellaChats=d.stellaChats.slice(0,100);});
      } catch(err) {out.innerHTML=`<p style="color:var(--danger)">${esc(err.message)}</p><p class="view-sub">В контекст вошло ${merged.length} записей. Можно загрузить локальную модель в блоке DREAMSCAPE выше или подключить внешний endpoint.</p>`;}
      return;
    }
    if (location.protocol === 'https:' && endpoint.startsWith('http://')) {
      out.innerHTML = `<p style="color:var(--danger)">Mixed content: HTTPS-страница не может вызвать HTTP endpoint.</p>`;
      return;
    }
    out.innerHTML = `<p class="view-sub">Retrieval: ${mode}, фрагментов ${merged.length}. Запрос…</p>`;
    try {
      const headers = { 'Content-Type': 'application/json' };
      if (key || window._stellarKey) headers.Authorization = 'Bearer ' + (key || window._stellarKey);
      const resp = await fetch(endpoint, {
        method: 'POST', headers,
        body: JSON.stringify({
          model,
          messages: [
            { role: 'system', content: 'Ты Stella — исследовательский ассистент STELLAR. Отвечай по-русски и опирайся только на предоставленные записи. Разделяй наблюдаемые данные, интерпретационные гипотезы и ограничения выборки. Не ставь диагнозов, не утверждай причинность и не выдавай символические трактовки за факты. При сравнении нескольких снов явно называй даты/записи, на которых основан вывод.' },
            { role: 'user', content: `Вопрос: ${q}\n\nФрагменты:\n${context || '(пусто)'}` }
          ],
          temperature: 0.3, max_tokens: 1600, stream: false
        })
      });
      const raw = await resp.text();
      if (!resp.ok) throw new Error('HTTP ' + resp.status + ' · ' + raw.slice(0, 280));
      const data = JSON.parse(raw);
      const answer = data.choices?.[0]?.message?.content || data.choices?.[0]?.text || data.response;
      if (!answer) throw new Error('Пустой ответ');
      out.innerHTML = `<div class="card-h">Ответ (${mode})</div><div style="white-space:pre-wrap;line-height:1.5">${esc(answer)}</div>`;
      S.store.updateData(d => {
        d.stellaChats = d.stellaChats || [];
        d.stellaChats.unshift({ question:q,answer,at:new Date().toISOString(),mode,
          provenance:merged.map(x=>({sourceId:x.d._sourceKey||('dream:'+x.d.id),sourceType:x.d._sourceType||'dream',date:x.d.date||null,relevance:Number.isFinite(x.score)?x.score:null,source:x.retrievalSource||mode})),
          orchestratorVersion:'2.0',
          engineVersion:'stella-retrieval-2.0' });
        d.stellaChats = d.stellaChats.slice(0, 40);
      });
    } catch (err) {
      out.innerHTML = `<p style="color:var(--danger)">${esc(err.message)}</p>` +
        scored.map(x => `<div class="list-item"><h3>${esc(x.d.title||'')}</h3><p>${esc((x.d.description||'').slice(0,140))}</p></div>`).join('');
    }
  }

  
  function compareSelected() {
    const select=document.getElementById('stDreams');
    const chosen=Array.from(select?.selectedOptions||[]).slice(0,8);
    if(chosen.length<2){S.utils.toast('Выбери минимум два сна для сравнения');return;}
    document.getElementById('stQ').value='Сравни выбранные записи. Для каждой укажи ключевые сходства и различия в сюжете, персонажах, локациях, эмоциях и многомерных индексах. Найди повторяющиеся мотивы, но отдели наблюдения от гипотез и не делай причинных выводов.';
    ask();
  }

  function askAboutDream(id) {
    const d = (S.store.data().dreams || []).find(x => x.id === id);
    if (!d) { S.utils.toast('Сон не найден'); return; }
    S.router.navigate('stella');
    setTimeout(() => {
      const q = document.getElementById('stQ');
      if (!q) return;
      q.value = 'Разбери этот сон по мотивам, персонажам, эмоциям и связям с архивом.\n\nНазвание: ' + (d.title||'') + '\nДата: ' + (d.date||'') + '\nТекст: ' + ((d.description||'').slice(0,1200)) + '\nТеги: ' + ((d.tags||[]).join(', ')) + '\nПерсонажи: ' + ((d.characters||[]).join(', ')) + '\nЛокации: ' + ((d.locations||[]).join(', '));
      const sel = document.getElementById('stDream');
      if (sel) sel.value = id;
    }, 50);
  }
  function askAboutEntity(type, name) {
    S.router.navigate('stella');
    setTimeout(() => {
      const q = document.getElementById('stQ');
      if (!q) return;
      const kind = type === 'location' ? 'локации' : type === 'tag' ? 'теге' : 'персонаже';
      q.value = 'Что известно об ' + kind + ' «' + name + '» по архиву снов? Какие связи, эмоции и динамика во времени?';
    }, 50);
  }
  function askAboutExperiment(id) {
    const ex = (S.store.data().experiments || []).find(x => x.id === id);
    if (!ex) return;
    S.router.navigate('stella');
    setTimeout(() => {
      const q = document.getElementById('stQ');
      if (!q) return;
      q.value = 'Прокомментируй эксперимент «' + ex.title + '». Гипотеза: ' + (ex.hypothesis||'—') + '. Метрика: ' + (ex.metric||'—') + '. Статус: ' + ex.status + '. Не утверждай причинность.';
    }, 50);
  }
  return { render, saveCfg, saveDreamscapeCfg, testDreamscapeLocal, loadDreamscapeLocalAI, unloadDreamscapeLocalAI, resetDreamscapePrompt, ask, usePreset, explainDream, compareSelected, askAboutDream, askAboutEntity, askAboutExperiment };

})();
