    return {
      inject: ['slots', 'sidebarRightTabs'],
      apply(ctx) {
        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: KIND,
          title: () => language().title,
          guide: [{ id: 'editor', order: 42, icon: DrawingHandIcon, title: () => language().title, description: () => language().description }],
        }), 'naicha-motion: sidebar tab type');
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({ name: 'sidebar.right.pane.tab', key: ID }, Panel)), 'naicha-motion: sidebar panel');
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab.title', () => ctx.slots.register({ name: 'sidebar.right.pane.tab.title', key: ID }, () => h('span', null, `✍ ${language().title}`))), 'naicha-motion: sidebar tab title');
      },
    };
