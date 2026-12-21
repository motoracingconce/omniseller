/** Detiene una búsqueda de Apify que se pasó de tiempo, para que no siga gastando saldo. */
export async function abortRun(runId: string): Promise<void> {
  try {
    await fetch(`https://api.apify.com/v2/actor-runs/${runId}/abort`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.APIFY_API_TOKEN}` },
    })
  } catch (err) {
    console.error('No se pudo detener la búsqueda en Apify:', err)
  }
}
