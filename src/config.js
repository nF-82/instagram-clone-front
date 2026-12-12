// The app name lives only here. To rename the app, change it in this one place
// (and the <title> in index.html).
export const APP_NAME = 'Lahza'

export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000').replace(/\/+$/, '')
