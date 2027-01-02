/** Descarga un archivo generado en el navegador. */
export async function downloadFile(filename: string, blob: Blob) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.append(link)
  link.click()
  link.remove()
  // Safari lee el archivo después del clic: no se puede liberar de inmediato.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
