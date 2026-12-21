const FORMULA_START = /^[=+\-@\t\r]/

/** Celda CSV entre comillas; un texto que empieza como fórmula no se ejecuta al abrirlo en Excel. */
export function csvCell(value: string | number | undefined): string {
  const text = String(value ?? '')
  const safe = typeof value === 'string' && FORMULA_START.test(text) ? `'${text}` : text
  return `"${safe.replace(/"/g, '""')}"`
}

/** Solo deja pasar enlaces web; los datos vienen de sitios externos. */
export function safeUrl(url: string): string | undefined {
  return /^https?:\/\//i.test(url) ? url : undefined
}
