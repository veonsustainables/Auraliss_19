/**
 * Paths inside the site. Locally the site sits at the root. On GitHub Pages it sits in a folder named after the repository,
 * set by SITE_BASE when it is built (see astro.config.mjs). Write every internal path through link().
 */
const root = import.meta.env.BASE_URL.replace(/\/$/, '');

/** An internal path, such as link('/contact'). A page gets the slash at its end that GitHub Pages asks for. Without it every click would first be sent on to the right address. */
export const link = (path: string) => root + path.replace(/^([^?#]*[^/?#])(?=$|[?#])/, (page) => (/\.\w+$/.test(page) ? page : `${page}/`));

/** The page path of a URL, without the folder the site is served from. */
export const here = (pathname: string) => {
  const p = pathname.replace(/\/$/, '');
  return (p.startsWith(root) ? p.slice(root.length) : p) || '/';
};
