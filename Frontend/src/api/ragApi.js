export const BASE_URL = `${window.location.protocol}//${window.location.hostname}:8000`

export const uploadFilesAPI = async (file) => {
  const formData = new FormData()
  formData.append('file', file)
  const res = await fetch(`${BASE_URL}/upload`, { method: 'POST', body: formData })
  if (!res.ok) throw new Error('Upload failed')
  return res.json()
}

export const getAnswerAPI = async (query) => {
  const res = await fetch(`${BASE_URL}/get_answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ q: query, type: 'short' })
  })
  if (!res.ok) throw new Error('Failed to get answer')
  return res.json()
}

export const clearCacheAPI = async () => {
  const res = await fetch(`${BASE_URL}/clear_cache`, { method: 'DELETE' })
  if (!res.ok) throw new Error('Failed to clear cache')
  return res.json()
}

export const getPdfPageUrl = async (chunkId) => {
  // Note: Browsers do not allow GET requests to have a body.
  // Using POST here to send the chunk_id JSON payload successfully.
  const res = await fetch(`${BASE_URL}/pdf-page`, {
    method: "POST",
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ "chunk_id": chunkId })
  })
  return res;
}
