const BASE_PATH = import.meta.env.BASE_URL.replace(/\/$/, '');

export function withBasePath(path: string): string {
  return `${BASE_PATH}${path}` || '/';
}

export function stripBasePath(pathname: string): string {
  if (!BASE_PATH) return pathname;
  if (pathname === BASE_PATH) return '/';
  return pathname.startsWith(`${BASE_PATH}/`) ? pathname.slice(BASE_PATH.length) : pathname;
}
