    function language() {
      const lang = String(navigator.language || 'zh').toLowerCase();
      return lang.startsWith('zh') ? COPY.zh : COPY.en;
    }
    function pick(value) {
      if (!value) return '';
      if (typeof value === 'string') return value;
      const lang = String(navigator.language || 'zh').toLowerCase();
      return lang.startsWith('zh') ? (value.zh || value.en || '') : (value.en || value.zh || '');
    }
    function fmt(seconds) {
      const value = Number(seconds);
      if (!Number.isFinite(value) || value <= 0) return '—';
      const m = Math.floor(value / 60);
      const s = value - m * 60;
      return m ? `${m}:${String(Math.floor(s)).padStart(2, '0')}` : `${value.toFixed(1)}s`;
    }
    function stamp(seconds) {
      const total = Math.max(0, Number(seconds) || 0);
      const m = Math.floor(total / 60);
      const s = Math.floor(total % 60);
      return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }

