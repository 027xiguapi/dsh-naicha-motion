    function StillStrip(props) {
      const { t, scenes, sceneIndex, onScenePick, aspect, fileUrl, artwork, scene, safePct,
        preview, scenePreview, previewFrame, previewIndex, playing, onFramePrev, onFrameNext, onTogglePlay, onScrub, controls } = props;
      return h('div', { className: 'nms-panel' },
        h('h4', null, h('i'), t.scenesTitle, h('span', { className: 'nms-small' }, `${scenes.length} ${t.sceneCount}`)),
        h('div', { className: 'nms-scenes' }, scenes.map((row, index) => h('button', {
          key: row.id || index, type: 'button', className: 'nms-scene', 'aria-current': index === sceneIndex,
          title: row.title || `${index + 1}`, onClick: () => onScenePick(index),
        }, row.image ? h('img', { src: fileUrl(row.image), alt: '' }) : null, h('span', null, row.title || `${index + 1}`)))),
        h('div', { className: `nms-canvas${aspect === '9:16' ? ' is-portrait' : ''}` }, artwork
          ? h('img', { src: artwork, alt: scene?.title || '' })
          : h('div', { className: 'nms-placeholder' }, t.noStill),
          h('div', { className: 'nms-safe' })),
        h('div', { className: 'nms-small' }, `底部 ${safePct}% 为字幕安全区`),
        preview && scenePreview ? h('div', { className: 'nms-row' },
          h('button', { className: 'nms-btn nms-btn-sm', disabled: previewFrame <= 0, onClick: onFramePrev }, '‹'),
          h('button', { className: 'nms-btn nms-btn-sm', onClick: onTogglePlay, title: playing ? '暂停' : '播放' }, playing ? '⏸' : '▶'),
          h('input', {
            type: 'range', min: 0, max: Math.max(0, scenePreview.frames - 1), value: previewIndex,
            onChange: (e) => onScrub(Number(e.target.value)), style: { flex: 1 },
          }),
          h('span', { className: 'nms-small' }, `${previewIndex + 1}/${scenePreview.frames} ${t.frame}`),
          h('button', { className: 'nms-btn nms-btn-sm', disabled: previewFrame >= scenePreview.frames - 1, onClick: onFrameNext }, '›'),
        ) : null,
        controls,
      );
    }

    function SceneControls(props) {
      const { t, scene, busy, stillRef, onStillPick, onStillUpload, duration, onDuration, onDurationCommit } = props;
      return scene ? h('div', { className: 'nms-row' },
        h('button', { className: 'nms-btn nms-btn-sm', disabled: busy, onClick: onStillPick }, t.importStill),
        h('span', { className: 'nms-small' }, t.duration),
        h('input', {
          className: 'nms-input', type: 'number', min: 0.8, max: 60, step: 0.5, style: { width: '68px' },
          value: duration,
          onChange: (e) => onDuration(Number(e.target.value) || 0),
          onBlur: onDurationCommit,
        }),
        h('input', {
          ref: stillRef, className: 'nms-file', type: 'file', accept: 'image/png,image/jpeg,image/webp',
          onChange: (e) => { onStillUpload(e.target.files?.[0]); e.target.value = ''; },
        }),
      ) : null;
    }

    function QaPanel(props) {
      const { t, report, reportText } = props;
      return h('details', { className: 'nms-details' },
        h('summary', null, `${t.qa}${report ? ` · ${report.ok ? '✓' : '⚠'}` : ''}`),
        h('pre', { className: 'nms-report' }, reportText),
      );
    }

    function RenderFooter(props) {
      const { t, busy, canSave, canRender, onSave, onPlan, onPreview, onFilm } = props;
      return h('div', { className: 'nms-foot' },
        h(Button, { disabled: busy || !canSave, onClick: onSave }, t.save),
        h(Button, { disabled: busy || !canRender, onClick: onPlan }, t.plan),
        h(Button, { disabled: busy || !canRender, onClick: onPreview }, t.preview),
        h(Button, { primary: true, disabled: busy || !canRender, onClick: onFilm }, t.film),
      );
    }

