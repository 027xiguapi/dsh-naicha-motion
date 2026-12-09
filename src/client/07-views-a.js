    // ---- Presentational components ---------------------------------------
    // Pure render helpers. They receive values and callbacks via props and
    // hold no state of their own; Panel keeps all state, effects and actions.
    // This keeps each screen section readable on its own without a bundler.

    function Header(props) {
      const { t, busy, projectId, onNew, onConsole } = props;
      return h('div', { className: 'nms-head' },
        h('div', { className: 'nms-heading' },
          h('div', { className: 'nms-title' }, t.title),
          h('div', { className: 'nms-subtitle' }, t.subtitle),
        ),
        h(Button, { sm: true, disabled: busy, onClick: onNew }, t.newProject),
        h(Button, { sm: true, disabled: !projectId, onClick: onConsole, title: t.consoleHint }, `⧉ ${t.console}`),
      );
    }

    function StyleGallery(props) {
      const { t, styles, styleId, busy, pick, onPick } = props;
      return h('div', { className: 'nms-styles' }, styles.map((style) => h('button', {
        key: style.id, type: 'button',
        className: `nms-card${styleId === style.id ? ' is-on' : ''}`,
        disabled: busy,
        onClick: () => onPick(style.id),
      },
        style.thumb ? h('img', { src: style.thumb, alt: pick(style.label), loading: 'lazy' }) : null,
        h('div', { className: 'nms-swatch' }, (style.swatches || []).map((color) => h('i', { key: color, style: { background: color } }))),
        h('b', null, pick(style.label)),
        h('p', null, pick(style.tagline)),
        styleId === style.id ? h('span', { className: 'nms-small' }, `✓ ${t.selected}`) : null,
      )));
    }

    function StyleStep(props) {
      const { t, styles, styleId, busy, projectId, pick, onPick, onNext } = props;
      return h('div', { className: 'nms-body' },
        h('div', { className: 'nms-paper' },
          h('div', { className: 'nms-panel' },
            h('h4', null, t.pickStyle),
            h('div', { className: 'nms-small' }, t.pickStyleHint),
          ),
          h(StyleGallery, { t, styles, styleId, busy, pick, onPick }),
          h('div', { className: 'nms-save-note' },
            h('b', null, t.saveHintTitle),
            h('div', { className: 'nms-small' }, t.saveHint),
          ),
        ),
        h('div', { className: 'nms-footnote' }, t.footNote),
        h('div', { className: 'nms-row' },
          h(Button, { primary: true, disabled: busy || !projectId, onClick: onNext }, `${t.next} → ${t.step2}`),
        ),
      );
    }

