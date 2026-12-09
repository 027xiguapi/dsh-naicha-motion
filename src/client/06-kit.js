    // Lightweight building blocks — a tiny in-file component kit so every
    // panel/button/field shares one look without pulling in a UI library.
    // (The DSH host loads this script with no bundler and only exposes React.)
    function Section(props) {
      const { title, hint, children } = props;
      const list = children == null ? [] : (Array.isArray(children) ? children : [children]);
      return h('section', { className: 'nms-panel' },
        title ? h('h4', null, h('i'), title) : null,
        hint ? h('div', { className: 'nms-small' }, hint) : null,
        ...list);
    }
    function Button(props) {
      const { primary, sm, children, ...rest } = props;
      const cls = `nms-btn${primary ? ' nms-btn-primary' : ''}${sm ? ' nms-btn-sm' : ''}${rest.className ? ' ' + rest.className : ''}`;
      const { className, ...dom } = rest;
      return h('button', { ...dom, type: dom.type || 'button', className: cls }, ...(Array.isArray(children) ? children : [children]));
    }
    function Tab(props) {
      const { on, children, ...dom } = props;
      return h('button', { ...dom, type: 'button', className: `nms-tab${on ? ' is-on' : ''}` }, children);
    }
    function Field(props) {
      const { label, children } = props;
      return h('div', null, h('label', { className: 'nms-small' }, label), children);
    }
    function Stepper(props) {
      const { step, onPick, t } = props;
      const items = [[1, t.step1], [2, t.step2]];
      return h('div', { className: 'nms-steps' }, items.map(([n, label]) => h('button', {
        key: n,
        type: 'button',
        className: `nms-step${step === n ? ' is-on' : ''}${step > n ? ' is-done' : ''}`,
        onClick: () => onPick(n),
      }, h('i', null, step > n ? '✓' : ['①', '②', '③'][n - 1] || String(n)), h('span', null, label))));
    }

