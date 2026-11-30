const THEME_KEY = 'rf-theme'

export function toggleTheme(): void {
  const isDark = document.documentElement.classList.toggle('dark')
  try {
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light')
  } catch {}
}
