// 诊断日志采集（设置页「记录诊断数据」开关）：主进程写 userData/diag.log。
// 只记录运行状态，不采集服务器配置、账号、聊天内容、自定义名称或台词。
(function () {
  const SAMPLE_MS = 15000;
  let enabled = false, samplerStarted = false, sampleTimer = 0, waitTimer = 0;
  let seq = 0, lastFrame = null, lastSampleT = 0;

  function cleanText(value, max = 800) {
    return String(value == null ? '' : value)
      .replace(/https?:\/\/[^\s)"']+/gi, '<url>')
      .replace(/\b[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}\b/g, '<email>')
      .replace(/\beyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\b/g, '<token>')
      .slice(0, max);
  }

  function safe(value, depth = 0, seen = new WeakSet()) {
    if (value == null || typeof value === 'boolean') return value;
    if (typeof value === 'number') return Number.isFinite(value) ? value : String(value);
    if (typeof value === 'string') return cleanText(value);
    if (value instanceof Error) return cleanText(value.stack || value.message, 1600);
    if (depth >= 2) return cleanText(value);
    if (typeof value === 'object') {
      if (seen.has(value)) return '<circular>';
      seen.add(value);
      if (Array.isArray(value)) return value.slice(0, 24).map((v) => safe(v, depth + 1, seen));
      const out = {};
      for (const [k, v] of Object.entries(value).slice(0, 48)) {
        if (/supabase|url|key|token|secret|password|session|email|qq|auth|cookie|customName|customPhrase|chatContent/i.test(k)) continue;
        out[k] = safe(v, depth + 1, seen);
      }
      return out;
    }
    return cleanText(value);
  }

  function emit(kind, name, details) {
    if (!enabled) return;
    const payload = {
      seq: ++seq,
      uptimeMs: Math.round(performance.now()),
      visibility: document.visibilityState,
      ...(details && typeof details === 'object' ? safe(details) : { value: safe(details) }),
    };
    window.api.diagLog(`[${kind}] ${name} ${JSON.stringify(payload)}`);
  }

  window.diagEvent = (name, details) => emit('event', name, details);
  window.diagStatus = () => ({ enabled, seq, samplerStarted });

  window.addEventListener('error', (e) => {
    emit('error', 'window.error', {
      message: e.message,
      source: e.filename,
      line: e.lineno,
      column: e.colno,
      stack: e.error && e.error.stack,
    });
  });
  window.addEventListener('unhandledrejection', (e) => {
    emit('error', 'unhandledrejection', { reason: e.reason && (e.reason.stack || e.reason.message || e.reason) });
  });
  for (const type of ['warning', 'error']) {
    const original = console[type === 'warning' ? 'warn' : 'error'].bind(console);
    console[type === 'warning' ? 'warn' : 'error'] = (...args) => {
      emit('console', type, { message: args.map((a) => cleanText(a && (a.stack || a.message || a))).join(' ') });
      original(...args);
    };
  }
  document.addEventListener('visibilitychange', () => emit('lifecycle', 'visibility', { state: document.visibilityState }));
  window.addEventListener('pagehide', () => emit('lifecycle', 'pagehide'));
  window.addEventListener('pageshow', (e) => emit('lifecycle', 'pageshow', { persisted: e.persisted }));
  window.addEventListener('online', () => emit('network', 'online'));
  window.addEventListener('offline', () => emit('network', 'offline'));
  document.addEventListener('webglcontextlost', () => emit('webgl', 'contextlost'), true);
  document.addEventListener('webglcontextrestored', () => emit('webgl', 'contextrestored'), true);

  function sample() {
    if (!enabled || !window.pet3d) return;
    try {
      const d = window.pet3d.debugInfo();
      const now = performance.now();
      const elapsed = lastSampleT ? (now - lastSampleT) / 1000 : SAMPLE_MS / 1000;
      const fps = lastFrame == null ? null : (d.frameCount - lastFrame) / elapsed;
      lastFrame = d.frameCount;
      lastSampleT = now;
      emit('sample', 'runtime', {
        fps: fps == null ? null : Number(fps.toFixed(1)),
        frameCount: d.frameCount,
        heapMB: performance.memory ? Number((performance.memory.usedJSHeapSize / 1048576).toFixed(1)) : null,
        heapLimitMB: performance.memory ? Number((performance.memory.jsHeapSizeLimit / 1048576).toFixed(0)) : null,
        renderMode: window.pet3d.renderMode,
        cake: window.currentCakeId || null,
        dpr: window.devicePixelRatio,
        glRenderer: d.glRenderer,
        softGL: d.softGL,
        perfMode: d.perfMode,
        effMode: d.effMode,
        effSSAA: d.effSSAA,
        fpsCap: d.fpsCap,
        window: d.win,
        petSize: d.petSize,
        chainRunning: d.chainRunning,
        procRunning: d.procRunning,
        moving: d.moving,
        exprClip: d.exprClip,
        exprTime: d.exprTime,
        exprHold: d.exprHold,
        exprRunning: d.exprRunning,
        standbyRunning: d.standbyRunning,
        standbyWeight: d.standbyWeight,
        eyeMaxOffset: d.eyeMaxOffset,
        eyeMaxRotationOffset: d.eyeMaxRotationOffset,
        eyeMaxScaleOffset: d.eyeMaxScaleOffset,
        eyeMaxPositionResidual: d.eyeMaxPositionResidual,
        eyeMaxRotationResidual: d.eyeMaxRotationResidual,
        eyeMaxScaleResidual: d.eyeMaxScaleResidual,
        eyeMaxRotationNode: d.eyeMaxRotationNode,
        eyeMaxScaleNode: d.eyeMaxScaleNode,
        standbyTime: d.standbyTime,
        animFrozen: d.animFrozen,
      });
    } catch (e) {
      emit('error', 'sample.failed', { message: e.message });
    }
  }

  function startSampler() {
    if (samplerStarted) return;
    samplerStarted = true;
    emit('lifecycle', 'diag.enabled', {
      ua: navigator.userAgent,
      platform: navigator.platform,
      language: navigator.language,
      hardwareConcurrency: navigator.hardwareConcurrency || null,
      deviceMemoryGB: navigator.deviceMemory || null,
      dpr: window.devicePixelRatio,
      screen: [screen.width, screen.height],
      viewport: [innerWidth, innerHeight],
      online: navigator.onLine,
    });
    const waitPet = () => {
      if (!enabled) return;
      if (!window.pet3d) {
        waitTimer = setTimeout(waitPet, 500);
        return;
      }
      window.pet3d.ready.then(() => {
        if (!enabled) return;
        lastFrame = null;
        lastSampleT = 0;
        sample();
        clearInterval(sampleTimer);
        sampleTimer = setInterval(sample, SAMPLE_MS);
      }).catch((e) => emit('error', 'pet3d.ready.failed', { message: e.message }));
    };
    waitPet();
  }

  function applyFlag(v) {
    const next = v === true;
    if (next === enabled) return;
    if (!next) emit('lifecycle', 'diag.disabled');
    enabled = next;
    if (enabled) startSampler();
    else {
      clearTimeout(waitTimer);
      clearInterval(sampleTimer);
      sampleTimer = 0;
      samplerStarted = false;
      lastFrame = null;
    }
  }

  window.api.getConfig().then((cfg) => applyFlag(cfg.diagLog)).catch(() => {});
  window.api.onPrefsChanged((cfg) => { if (cfg.diagLog != null) applyFlag(cfg.diagLog); });
})();
