import axios from 'axios'

const apiOrigin = (() => {
  try {
    return new URL(import.meta.env.VITE_API_URL, window.location.origin).origin
  } catch {
    return ''
  }
})()

export const resolveMediaUrl = (value) => {
  if (!value) return ''
  if (/^https?:\/\//i.test(value)) return value
  return `${apiOrigin}${value.startsWith('/') ? value : `/${value}`}`
}

const publicWebsiteService = {
  async getProjects(signal) {
    // Anonymous requests must never trigger the workspace's session redirect.
    const { data } = await axios.get('public/v1/products/', {
      baseURL: import.meta.env.VITE_API_URL || '/api',
      timeout: 10000,
      signal,
    })
    return data
  },
}

export default publicWebsiteService
