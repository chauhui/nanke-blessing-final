export function getYoutubeEmbedUrl(value?: string) {
  if (!value) return ''
  try {
    const url = new URL(value)
    const id = url.hostname === 'youtu.be'
      ? url.pathname.slice(1)
      : url.searchParams.get('v') || url.pathname.match(/\/embed\/([^/?]+)/)?.[1]
    return id ? `https://www.youtube.com/embed/${id}` : value
  } catch {
    return value.startsWith('https://www.youtube.com/embed/') ? value : ''
  }
}
