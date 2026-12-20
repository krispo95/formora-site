import { track } from './analytics/track';

/**
 * Counts App Store clicks. The link works on its own: tracking is a
 * listener on the side, never something the navigation waits for.
 */
document.addEventListener('click', (event) => {
  const link = (event.target as Element | null)?.closest<HTMLAnchorElement>('a[data-store-link]');
  if (!link) return;
  const toolId = document.querySelector<HTMLElement>('[data-tool-id]')?.dataset.toolId;
  const placement = link.dataset.placement;
  track('web_appstore_clicked', {
    ...(toolId ? { tool_id: toolId } : {}),
    page_type: (document.documentElement.dataset.pageType as 'tool' | 'guide' | 'hub') ?? 'hub',
    ...(placement === 'after_result' || placement === 'page_footer' || placement === 'header' ? { placement } : {}),
  });
});
