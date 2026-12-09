    const React = require('react');
    const h = React.createElement;
    const { useCallback, useEffect, useMemo, useRef, useState } = React;
    const ID = 'dsh-naicha-motion';
    const KIND = 'naicha-motion-workbench';
    const API = '/naicha/api';

    // Sidebar start-page guide icon: hand holding a drawing pen.
    // The host renders `entry.icon ?? CubeGlyph`, so supplying this replaces
    // the default cube and drops its placeholder tint.
    const DrawingHandIcon = ({ size = 24, className }) => h('svg', {
      width: size, height: size, viewBox: '0 0 48 48', fill: 'none',
      xmlns: 'http://www.w3.org/2000/svg', className, 'aria-hidden': 'true',
    },
      h('path', {
        fillRule: 'evenodd', clipRule: 'evenodd',
        d: 'M24 24V19L39 4L44 9L29 24H24Z',
        fill: 'none', stroke: '#539CFA', strokeWidth: 4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
      h('path', {
        d: 'M16 24H9C6.23858 24 4 26.2386 4 29C4 31.7614 6.23858 34 9 34H39C41.7614 34 44 36.2386 44 39C44 41.7614 41.7614 44 39 44H18',
        stroke: '#539CFA', strokeWidth: 4,
        strokeLinecap: 'round', strokeLinejoin: 'round',
      }),
    );

