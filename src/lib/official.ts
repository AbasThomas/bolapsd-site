/**
 * Off by default. While it is off the site says plainly that it is a concept, asks nobody for their
 * details and stays out of search engines. Set VITE_OFFICIAL=true once BOLAPSD has approved it.
 */
export const official = import.meta.env.VITE_OFFICIAL === 'true'
export const STORE = 'https://bolapsd.xyz/'
