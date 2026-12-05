export type ColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'color-scheme';

export function getSystemScheme(): ColorScheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function getStoredScheme(): ColorScheme | null {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === 'light' || value === 'dark' ? value : null;
  } catch {
    return null;
  }
}

export function applyMetaScheme(stored: ColorScheme | null): void {
  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
  if (meta) {
    meta.content = stored ?? 'light dark';
  }
}

export function toggleColorScheme(): ColorScheme | null {
  const system = getSystemScheme();
  const currentRendered: ColorScheme = getStoredScheme() ?? system;
  const target: ColorScheme = currentRendered === 'dark' ? 'light' : 'dark';

  try {
    if (target === system) {
      localStorage.removeItem(STORAGE_KEY);
      applyMetaScheme(null);
      return null;
    } else {
      localStorage.setItem(STORAGE_KEY, target);
      applyMetaScheme(target);
      return target;
    }
  } catch {
    applyMetaScheme(target);
    return target;
  }
}
