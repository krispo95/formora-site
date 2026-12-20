/**
 * Facts about the site and the app that more than one page needs.
 */

export const APP_STORE_ID = '6781046163';
/** Provider token from App Store Connect; same as the landing page uses. */
const PROVIDER_TOKEN = '129030541';

/**
 * The App Store link, with a campaign label so App Analytics can tell the
 * tools' visitors apart from the landing page's. Region-neutral on purpose:
 * apps.apple.com/app/id… opens the visitor's own storefront.
 */
export function storeUrl(campaign: string): string {
  const ct = campaign.replace(/[^a-z0-9_]/gi, '_').slice(0, 40);
  return `https://apps.apple.com/app/id${APP_STORE_ID}?pt=${PROVIDER_TOKEN}&ct=${ct}&mt=8`;
}

export const PRIVACY_URL = 'https://krispo95.github.io/formora-legal/privacy.html';
export const TERMS_URL = 'https://krispo95.github.io/formora-legal/terms.html';

/** A path inside the site, with the base the site is served under. */
export function href(path: string): string {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return `${base}/${path.replace(/^\//, '')}`;
}
