    function ConfigSection(props) {
      const { t, aspect, gender, refImage, busy, fileUrl, refInputRef, onAspect, onGender, onRefPick, onRefClear, onRefUpload } = props;
      return h(Section, { title: t.configTitle, hint: t.configHint },
        h('div', { className: 'nms-cfg' },
          h(Field, { label: t.aspect },
            h('div', { className: 'nms-aspects' },
              h(Button, { className: aspect === '16:9' ? 'is-on' : '', disabled: busy, onClick: () => onAspect('16:9', 1920, 1080) }, '16:9'),
              h(Button, { className: aspect === '9:16' ? 'is-on' : '', disabled: busy, onClick: () => onAspect('9:16', 1080, 1920) }, '9:16'))),
          h(Field, { label: t.actor },
            h('select', { className: 'nms-select', style: { maxWidth: 'none' }, value: gender, onChange: (e) => onGender(e.target.value) },
              h('option', { value: 'male' }, t.male),
              h('option', { value: 'female' }, t.female))),
          h(Field, { label: t.refImage },
            refImage
              ? h('img', { className: 'nms-refimg', src: fileUrl(refImage), alt: '' })
              : h('button', { className: 'nms-drop', type: 'button', disabled: busy, onClick: onRefPick }, t.refPick),
            refImage ? h('button', { className: 'nms-btn nms-btn-sm', onClick: onRefClear }, t.clear) : null,
            h('input', {
              ref: refInputRef, className: 'nms-file', type: 'file', accept: 'image/png,image/jpeg,image/webp',
              onChange: (e) => { onRefUpload(e.target.files?.[0]); e.target.value = ''; },
            }))),
      );
    }

    function AudioSection(props) {
      const { t, audio, actorLabel, fileUrl, audioRef, onUpload, onClear } = props;
      return h(Section, { title: t.audioTitle, hint: `${t.audioHint} ${actorLabel}` },
        audio?.file
          ? h('div', { className: 'nms-row' },
            h('span', { className: 'nms-chip' }, h('b', null, audio.name || 'audio'), h('em', null, audio.duration ? fmt(audio.duration) : '—')),
            h('button', { className: 'nms-btn nms-btn-sm', onClick: onClear }, t.clear),
          )
          : h('button', { className: 'nms-drop', type: 'button', onClick: () => audioRef.current?.click() }, t.audioDrop),
        audio?.file ? h('audio', { className: 'nms-audio', controls: true, src: fileUrl(audio.file) }) : null,
        h('input', {
          ref: audioRef, className: 'nms-file', type: 'file',
          accept: 'audio/mpeg,audio/wav,audio/x-wav,audio/mp4,audio/aac,audio/ogg,audio/flac,.mp3,.wav,.m4a,.aac,.ogg,.flac',
          onChange: (e) => { onUpload(e.target.files?.[0]); e.target.value = ''; },
        }),
        audio?.file ? null : h('div', { className: 'nms-small' }, t.audioSkip),
      );
    }

    function CueList(props) {
      const { cues, onEdit } = props;
      return h('div', { className: 'nms-cues' }, cues.map((cue, index) => h('div', { key: index, className: 'nms-cue' },
        h('time', null, stamp(cue.start)),
        h('input', { className: 'nms-input', value: cue.text, onChange: (e) => onEdit(index, e.target.value) }),
      )));
    }

    function SubtitleSection(props) {
      const { t, pick, srtMode, onSrtMode, srtRef, examples, sentence, onSentence, granularity,
        onGranularity, onExamplePick, busy, onGenerate, generateLabel, cues, onEditCue,
        shortCues, srtFile, onSrtUpload } = props;
      return h(Section, { title: t.srtTitle, hint: t.srtHint },
        h('div', { className: 'nms-tabs' },
          h(Tab, { on: srtMode === 'sentence', onClick: () => onSrtMode('sentence') }, t.tabSentence),
          h(Tab, { on: srtMode === 'upload', onClick: () => onSrtMode('upload') }, t.tabUpload),
        ),
        srtMode === 'upload'
          ? h('button', { className: 'nms-drop', type: 'button', onClick: () => srtRef.current?.click() }, t.srtDrop)
          : h('div', { className: 'nms-panel', style: { padding: 0, border: 'none', background: 'transparent', gap: '6px' } },
            examples.length ? h('div', { className: 'nms-row' },
              h('span', { className: 'nms-small' }, `${t.example}：`),
              examples.map((example) => h('button', {
                key: example.id, type: 'button', className: 'nms-btn nms-btn-sm',
                onClick: () => onExamplePick(example),
              }, pick(example.label)))) : null,
            h('label', { className: 'nms-small' }, t.sentenceLabel),
            h('textarea', {
              className: 'nms-area', value: sentence, placeholder: t.sentencePlaceholder,
              onChange: (e) => onSentence(e.target.value),
            }),
            h('div', { className: 'nms-row' },
              h('span', { className: 'nms-small' }, t.granularity),
              h(Tab, { on: granularity === 'clause', onClick: () => onGranularity('clause') }, t.clause),
              h(Tab, { on: granularity === 'sentence', onClick: () => onGranularity('sentence') }, t.sentenceMode),
              h(Button, { primary: true, sm: true, disabled: busy || !sentence.trim(), onClick: onGenerate }, generateLabel),
            ),
          ),
        h('input', {
          ref: srtRef, className: 'nms-file', type: 'file', accept: '.srt,text/plain',
          onChange: (e) => { onSrtUpload(e.target.files?.[0]); e.target.value = ''; },
        }),
        cues.length ? h('div', { className: 'nms-row' },
          h('span', { className: 'nms-chip' }, `${cues.length} ${t.cues}`),
          h('span', { className: 'nms-chip' }, `${t.total} ${fmt(cues[cues.length - 1]?.end)}`),
          srtFile ? h('span', { className: 'nms-chip' }, srtFile) : null,
        ) : null,
        shortCues ? h('div', { className: 'nms-warn' }, `⚠ ${t.cueShort}`) : null,
        cues.length ? h(CueList, { cues, onEdit: onEditCue }) : null,
      );
    }

    function ApplySection(props) {
      const { t, groupMode, onGroupMode, maxSeconds, onMaxSeconds, busy, onApply, onSave, canSave } = props;
      return h(Section, { title: t.applyTitle, hint: t.applyHint },
        h('div', { className: 'nms-tabs' },
          h(Tab, { on: groupMode === 'auto', onClick: () => onGroupMode('auto') }, t.modeAuto),
          h(Tab, { on: groupMode === 'each', onClick: () => onGroupMode('each') }, t.modeEach),
        ),
        groupMode === 'auto' ? h('div', { className: 'nms-row' },
          h('span', { className: 'nms-small' }, t.maxSeconds),
          h('input', { className: 'nms-input', type: 'number', min: 2, max: 20, step: 1, value: maxSeconds, style: { width: '64px' }, onChange: (e) => onMaxSeconds(Number(e.target.value) || 6) }),
          h('span', { className: 'nms-small' }, t.seconds),
        ) : null,
        h('div', { className: 'nms-row' },
          h(Button, { primary: true, disabled: busy, onClick: onApply }, t.apply),
          h(Button, { disabled: busy || !canSave, onClick: onSave }, t.save),
        ),
      );
    }

    function GenerateCta(props) {
      const { t, busy, canGenerate, onGenerate } = props;
      return h('button', {
        className: 'nms-cta', type: 'button', disabled: busy || !canGenerate,
        title: canGenerate ? '' : t.needScenes, onClick: onGenerate,
      },
        h('span', null,
          h('b', null, t.generate),
          h('span', null, t.generateHint),
        ),
      );
    }

