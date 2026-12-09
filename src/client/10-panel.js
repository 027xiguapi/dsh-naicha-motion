    function Panel(props) {
      const t = language();
      const tabInfo = typeof props.useTabInfo === 'function' ? props.useTabInfo() : null;
      const tabActions = tabInfo?.tab?.actions || null;
      const navigationProjectId = tabInfo?.tab?.navigation?.params?.projectId || '';
      const projectFromAddress = tabInfo?.tab?.navigation?.address?.match?.(/[?&]project=([^&]+)/)?.[1];

      const [projectId, setProjectId] = useState('');
      const [project, setProject] = useState(null);
      const [projectDir, setProjectDir] = useState('');
      const [styles, setStyles] = useState(FALLBACK_STYLES);
      const [step, setStep] = useState(1);
      const [busy, setBusy] = useState(false);
      const [, setStatus] = useState(t.ready);
      const [error, setError] = useState('');
      const [retryNonce, setRetryNonce] = useState(0);
      const [srtMode, setSrtMode] = useState('sentence');
      const [sentence, setSentence] = useState('');
      const [sceneIndex, setSceneIndex] = useState(0);
      const [bundle, setBundle] = useState(null);
      const [examples, setExamples] = useState([]);
      const [generated, setGenerated] = useState(null);
      const [granularity, setGranularity] = useState('clause');
      const [report, setReport] = useState(null);
      const [preview, setPreview] = useState(null);
      const [previewFrame, setPreviewFrame] = useState(0);
      const [playing, setPlaying] = useState(false);
      const [groupMode, setGroupMode] = useState('auto');
      const [maxSeconds, setMaxSeconds] = useState(6);
      const audioRef = useRef(null);
      const srtRef = useRef(null);
      const stillRef = useRef(null);
      const refImageRef = useRef(null);
      const projectRef = useRef(null);
      const draftRef = useRef(null);
      projectRef.current = project;

      const api = useCallback(async (path, options = {}) => {
        const headers = new Headers(options.headers || {});
        if (options.body && !(options.body instanceof Blob)) headers.set('content-type', 'application/json');
        const response = await fetch(`${API}${path}`, { ...options, headers });
        const type = response.headers.get('content-type') || '';
        const body = type.includes('application/json') ? await response.json() : await response.blob();
        if (!response.ok) throw new Error(body?.error || `HTTP ${response.status}`);
        return body;
      }, []);

      const refreshList = useCallback(async () => {
        const value = await api('/projects');
        return value.projects || [];
      }, [api]);

      const openProject = useCallback(async (id) => {
        const value = await api(`/projects/${encodeURIComponent(id)}`);
        setProjectId(id);
        setProject(value.project);
        setProjectDir(value.dir || '');
        setSceneIndex(0);
        setReport(null);
        setPreview(null);
        setPreviewFrame(0);
        setBundle(null);
        setGenerated(null);
        setStep(1); // always open on the style step
        return value.project;
      }, [api]);

      useEffect(() => {
        let alive = true;
        (async () => {
          try {
            setError('');
            const active = tabActions?.getState?.() || null;
            const currentId = navigationProjectId || projectFromAddress || active?.projectId;
            api('/styles').then((value) => { if (alive && value?.styles?.length) setStyles(value.styles); }).catch(() => {});
            api('/examples').then((value) => { if (alive && value?.examples?.length) setExamples(value.examples); }).catch(() => {});
            if (typeof currentId === 'string' && currentId) { await openProject(currentId); return; }
            const rows = await refreshList();
            if (!alive) return;
            if (!rows.length) {
              const created = await api('/projects', { method: 'POST', body: JSON.stringify({ title: t.newTitle }) });
              await refreshList();
              await openProject(created.id);
            } else {
              await openProject(rows[0].id);
            }
          } catch (e) {
            if (alive) setError(e.message || t.apiError);
          }
        })();
        return () => { alive = false; };
      }, [retryNonce]);

      const scenes = project?.scenes || [];
      const scene = scenes[sceneIndex] || null;
      const cues = project?.subtitles?.cues || [];
      const audio = project?.audio || null;
      const aspect = (Number(project?.spec?.width) || 1920) >= (Number(project?.spec?.height) || 1080) ? '16:9' : '9:16';
      const safePct = Math.round((Number(project?.caption_safe_ratio) || 0.24) * 100);
      const gender = project?.voice?.gender === 'female' ? 'female' : 'male';
      const actorLabel = gender === 'female' ? t.female : t.male;

      const persist = useCallback(async (next) => {
        if (!next) return null;
        const value = await api(`/projects/${encodeURIComponent(projectId)}`, { method: 'PUT', body: JSON.stringify(next) });
        setProject(value.project || next);
        await refreshList().catch(() => {});
        return value.project || next;
      }, [api, projectId, refreshList]);

      const patchProject = useCallback(async (patch) => {
        const next = { ...projectRef.current, ...patch };
        setProject(next);
        try { await persist(next); } catch (e) { setError(e.message || t.apiError); }
      }, [persist, t]);

      const setAspect = useCallback((id, width, height) => patchProject({
        aspect: id, spec: { ...(projectRef.current?.spec || {}), width, height, fps: projectRef.current?.spec?.fps || 24 },
      }), [patchProject]);

      const uploadReference = useCallback(async (file) => {
        if (!file || !projectId) return;
        setBusy(true); setStatus(t.running);
        try {
          const result = await api(`/projects/${encodeURIComponent(projectId)}/image?name=${encodeURIComponent(file.name)}`, {
            method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' },
          });
          await patchProject({ character_ref: result.image });
          setStatus(t.refImage);
        } catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, patchProject, projectId, t]);

      const fileUrl = useCallback((relative) => {
        if (!relative || !projectId) return '';
        return `${API}/projects/${encodeURIComponent(projectId)}/file/${relative.split('/').map(encodeURIComponent).join('/')}`;
      }, [projectId]);

      const patchScene = useCallback((patch) => {
        setProject((old) => {
          if (!old) return old;
          const next = [...(old.scenes || [])];
          next[sceneIndex] = { ...next[sceneIndex], ...patch };
          return { ...old, scenes: next };
        });
      }, [sceneIndex]);

      const newProject = useCallback(async () => {
        setBusy(true);
        try {
          const value = await api('/projects', { method: 'POST', body: JSON.stringify({ title: t.newTitle }) });
          await refreshList();
          await openProject(value.id);
          setStatus(t.ready);
        } catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, openProject, refreshList, t]);

      const openConsole = useCallback(() => {
        if (!projectId) return;
        const url = `${API.replace(/\/api$/, '')}/console?project=${encodeURIComponent(projectId)}`;
        const win = window.open(url, '_blank');
        if (!win) setStatus(url);
      }, [projectId]);

      /* ---------- step 1: style ---------- */
      const chooseStyle = useCallback(async (id) => {
        if (!project) return;
        const next = { ...project, style: id };
        setProject(next);
        setBusy(true);
        try { await persist(next); setStatus(t.styleSaved); setStep(2); }
        catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [persist, project, t]);

      /* ---------- step 2: audio + subtitles ---------- */
      const uploadAudio = useCallback(async (file) => {
        if (!file || !projectId) return;
        setBusy(true); setStatus(t.running);
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/audio?name=${encodeURIComponent(file.name)}`, {
            method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' },
          });
          setProject(value.project);
          const suffix = value.realigned ? ` · ${t.realigned}` : '';
          setStatus(value.duration ? `${t.audioSaved} · ${fmt(value.duration)}${suffix}` : t.audioSaved);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, projectId, t]);

      const clearAudio = useCallback(async () => {
        if (!project) return;
        const next = { ...project, audio: null };
        setProject(next);
        try { await persist(next); setStatus(t.ready); } catch (e) { setError(e.message || t.apiError); }
      }, [persist, project, t]);

      const submitSubtitles = useCallback(async (payload) => {
        if (!projectId) return null;
        setBusy(true); setStatus(t.running);
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/subtitles`, {
            method: 'POST', body: JSON.stringify({ ...payload, maxChars: payload.maxChars || (granularity === 'sentence' ? 30 : 18), mode: payload.mode || granularity, duration: audio?.duration || 0 }),
          });
          setProject(value.project);
          setStatus(`${t.srtSaved} · ${value.subtitles?.cues?.length || 0} ${t.cues}`);
          return value;
        } catch (e) { setStatus(e.message || t.apiError); return null; }
        finally { setBusy(false); }
      }, [api, audio, granularity, projectId, t]);

      const uploadSrt = useCallback(async (file) => {
        if (!file) return;
        const text = await file.text();
        await submitSubtitles({ srt: text });
      }, [submitSubtitles]);

      const generateSrt = useCallback(async () => {
        if (!sentence.trim()) return;
        await submitSubtitles({ text: sentence.trim() });
      }, [sentence, submitSubtitles]);

      const editCue = useCallback((index, text) => {
        setProject((old) => {
          if (!old?.subtitles) return old;
          const next = old.subtitles.cues.map((cue, i) => (i === index ? { ...cue, text } : cue));
          return { ...old, subtitles: { ...old.subtitles, cues: next } };
        });
      }, []);

      const applyScenes = useCallback(async () => {
        if (!projectId) return;
        setBusy(true); setStatus(t.running);
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/subtitles/apply`, {
            method: 'POST', body: JSON.stringify({ cues, mode: groupMode, maxSeconds }),
          });
          setProject(value.project);
          setSceneIndex(0);
          setBundle(null);
          setStatus(`${t.applied} · ${value.scenes?.length || 0} ${t.sceneCount} · ${t.generate}`);
          setGenerated(null);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, cues, groupMode, maxSeconds, projectId, t]);

      /* ---------- step 3: prompts ---------- */
      const loadBundle = useCallback(async () => {
        if (!projectId) return null;
        try {
          const value = await api(`/projects/${encodeURIComponent(projectId)}/prompt`, { method: 'POST', body: '{}' });
          setBundle(value.bundle || null);
          if (value.dir) setProjectDir(value.dir);
          return value.bundle || null;
        } catch (e) { setStatus(e.message || t.apiError); return null; }
      }, [api, projectId, t]);

      const copyText = useCallback(async (text, label) => {
        try { await navigator.clipboard.writeText(text); setStatus(`${t.copied}${label ? ` · ${label}` : ''}`); }
        catch { setStatus(text.slice(0, 120)); }
      }, [t]);

      const sendTask = useCallback((task) => {
        if (!task) return;
        if (tabActions?.applyToComposer) {
          try { tabActions.applyToComposer(task); setStatus(t.copied); return; } catch { /* clipboard fallback */ }
        }
        copyText(task);
      }, [copyText, tabActions, t]);

      const generateAnimation = useCallback(async () => {
        if (!projectId || !scenes.length) return;
        setBusy(true); setStatus(t.generatingTask);
        try {
          await persist(projectRef.current);
          const result = await loadBundle();
          if (!result) throw new Error(t.apiError);
          const seconds = scenes.reduce((sum, row) => sum + (Number(row.duration) || 0), 0);
          setGenerated({ ...result.config, scenes: scenes.length, seconds: seconds.toFixed(1) });
          sendTask(result.agentTask);
          setStatus(`${t.generated} · ${scenes.length} ${t.sceneCount} · ${fmt(seconds)}`);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, fmt, loadBundle, persist, projectId, scenes, sendTask, t]);

      const uploadStill = useCallback(async (file) => {
        if (!file || !projectId || !scene) return;
        setBusy(true); setStatus(t.running);
        try {
          const result = await api(`/projects/${encodeURIComponent(projectId)}/image?name=${encodeURIComponent(file.name)}`, {
            method: 'POST', body: file, headers: { 'content-type': file.type || 'application/octet-stream' },
          });
          const next = {
            ...projectRef.current,
            scenes: (projectRef.current.scenes || []).map((row, i) => (i === sceneIndex ? { ...row, image: result.image } : row)),
          };
          setProject(next);
          await persist(next);
          setStatus(t.saved);
        } catch (e) { setStatus(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, persist, projectId, scene, sceneIndex, t]);

      const render = useCallback(async (command) => {
        if (!projectId) return;
        setBusy(true); setError(''); setStatus(t.running);
        try {
          await api(`/projects/${encodeURIComponent(projectId)}`, { method: 'PUT', body: JSON.stringify(projectRef.current) });
          const value = await api(`/projects/${encodeURIComponent(projectId)}/render`, { method: 'POST', body: JSON.stringify({ command }) });
          setReport(value.report || null); setPreview(value.preview || null); setPreviewFrame(0);
          const last = value.events?.filter((e) => e.event === 'done').at(-1);
          setStatus(last?.ok === false || value.report?.ok === false ? t.qaFail : t.qaOk);
        } catch (e) { setError(e.message || t.apiError); }
        finally { setBusy(false); }
      }, [api, projectId, t]);

      const scenePreview = preview?.scenes?.[sceneIndex] || null;
      const previewIndex = scenePreview ? Math.min(Math.max(0, previewFrame), Math.max(0, scenePreview.frames - 1)) : 0;
      const previewSrc = scenePreview ? fileUrl(`out/preview/${scenePreview.dir}/${String(previewIndex).padStart(4, '0')}.jpg`) : '';
      const artwork = previewSrc || fileUrl(scene?.image);

      // Play the rendered preview frames at the preview fps (10 by default).
      useEffect(() => {
        if (!playing || !scenePreview) return undefined;
        const fps = Number(preview?.fps) || 10;
        const last = Math.max(0, scenePreview.frames - 1);
        const timer = setInterval(() => {
          setPreviewFrame((frame) => (frame >= last ? 0 : frame + 1));
        }, Math.max(33, Math.round(1000 / fps)));
        return () => clearInterval(timer);
      }, [playing, scenePreview, preview?.fps]);
      const shortCues = cues.filter((cue) => cue.end - cue.start < 1.4).length;

      /* ---------- render: compose pure view components ---------- */
      const header = h(Header, { t, busy, projectId, onNew: newProject, onConsole: openConsole });

      const step1 = h(StyleStep, {
        t, styles, styleId: project?.style, busy, projectId, pick,
        onPick: chooseStyle, onNext: () => setStep(2),
      });

      const configPanel = h(ConfigSection, {
        t, aspect, gender, refImage: project?.character_ref, busy, fileUrl, refInputRef: refImageRef,
        onAspect: setAspect,
        onGender: (value) => patchProject({ voice: { ...(project?.voice || {}), gender: value } }),
        onRefPick: () => refImageRef.current?.click(),
        onRefClear: () => patchProject({ character_ref: '' }),
        onRefUpload: uploadReference,
      });

      const audioPanel = h(AudioSection, {
        t, audio, actorLabel, fileUrl, audioRef,
        onUpload: uploadAudio, onClear: clearAudio,
      });

      const subtitlePanel = h(SubtitleSection, {
        t, pick, srtMode, onSrtMode: setSrtMode, srtRef, examples,
        sentence, onSentence: setSentence, granularity, onGranularity: setGranularity,
        onExamplePick: (example) => {
          setSentence(example.text);
          setGranularity(example.maxChars >= 30 ? 'sentence' : 'clause');
          setStatus(`${pick(example.label)} · ${t.genSrt}`);
        },
        busy, onGenerate: generateSrt,
        generateLabel: busy ? t.generating : (cues.length ? t.regen : t.genSrt),
        cues, onEditCue: editCue, shortCues,
        srtFile: project?.subtitles?.file ? project.subtitles.file.split('/').pop() : null,
        onSrtUpload: uploadSrt,
      });

      const applyPanel = cues.length ? h(ApplySection, {
        t, groupMode, onGroupMode: setGroupMode, maxSeconds, onMaxSeconds: setMaxSeconds,
        busy, onApply: applyScenes, canSave: !!project,
        onSave: () => persist(projectRef.current),
      }) : null;

      const generateCta = h(GenerateCta, { t, busy, canGenerate: scenes.length, onGenerate: generateAnimation });

      const sceneControls = scene ? h(SceneControls, {
        t, scene, busy, stillRef,
        onStillPick: () => stillRef.current?.click(), onStillUpload: uploadStill,
        duration: Math.round((scene.duration || 4) * 10) / 10,
        onDuration: (value) => {
          const next = { ...project, scenes: (project.scenes || []).map((row, i) => (i === sceneIndex ? { ...row, duration: value } : row)) };
          draftRef.current = next;
          setProject(next);
        },
        onDurationCommit: () => { const next = draftRef.current; draftRef.current = null; if (next) persist(next).catch(() => {}); },
      }) : null;

      const sceneStrip = h(StillStrip, {
        t, scenes, sceneIndex, onScenePick: (index) => { setSceneIndex(index); setPreviewFrame(0); },
        aspect, fileUrl, artwork, scene, safePct,
        preview, scenePreview, previewFrame, previewIndex, playing,
        onFramePrev: () => setPreviewFrame((f) => Math.max(0, f - 1)),
        onFrameNext: () => setPreviewFrame((f) => Math.min(scenePreview.frames - 1, f + 1)),
        onTogglePlay: () => setPlaying((v) => !v),
        onScrub: (value) => { setPlaying(false); setPreviewFrame(value); },
        controls: sceneControls,
      });

      const reportText = report
        ? JSON.stringify({ ok: report.ok, style: report.style, failures: report.failures, scene: report.scenes?.[sceneIndex] }, null, 2)
        : t.noReport;

      const footer = h(RenderFooter, {
        t, busy, canSave: !!project, canRender: scenes.length,
        onSave: () => persist(projectRef.current),
        onPlan: () => render('plan'), onPreview: () => render('preview'), onFilm: () => render('film'),
      });

      const step2 = h('div', { className: 'nms-body' },
        h('div', { className: 'nms-paper' },
          configPanel,
          audioPanel,
          subtitlePanel,
          applyPanel,
          generateCta,
          generated ? h('div', { className: 'nms-done' }, `✓ ${t.generated} · ${generated.scenes} ${t.sceneCount} / ${generated.seconds}s · ${generated.aspect} · ${generated.voiceLabel}`) : null,
          scenes.length ? h('details', { className: 'nms-details' },
            h('summary', null, `${t.advanced} · ${scenes.length} ${t.sceneCount}`),
            sceneStrip,
            scenes.some((row) => !row.image)
              ? h('div', { className: 'nms-warn' }, `⚠ ${scenes.filter((row) => !row.image).length} / ${scenes.length} ${t.missingStills}`)
              : null,
            h(QaPanel, { t, report, reportText }),
            footer,
          ) : null,
        ),
        h('div', { className: 'nms-row' },
          h(Button, { onClick: () => setStep(1) }, `← ${t.back}`),
        ),
      );

      return h('div', { className: 'nms-root' },
        h('style', null, CSS),
        header,
        error ? h('div', { className: 'nms-warn', role: 'alert' },
          `${t.apiError} ${error}`,
          h('button', { className: 'nms-btn nms-btn-sm', style: { marginLeft: '6px' }, onClick: () => setRetryNonce((n) => n + 1) }, t.retry),
        ) : null,
        project ? h(Stepper, { step, onPick: setStep, t }) : null,
        !project
          ? h('div', { className: 'nms-placeholder' }, t.empty)
          : step === 1 ? step1 : step2,
      );
    }

