import { useCallback } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import { toast } from 'react-toastify'
import { API_URL } from '../config'
import { logout } from '../redux/userSlice'

// Request to our API with the token. Same steps as getUsers in Home.jsx,
// written once so every request on the home page handles errors the same way:
// - 401: the session is over, log out (MainLayout then opens /login)
// - other errors: throws Error with the server's message
//
// const api = useApi()
// const data = await api('/posts/feed')
// await api('/posts', { method: 'POST', body: { image } })
export function useApi() {
  const token = useSelector((state) => state.user.token)
  const dispatch = useDispatch()

  return useCallback(
    async (path, { method = 'GET', body, signal } = {}) => {
      let res
      try {
        res = await fetch(`${API_URL}${path}`, {
          method,
          signal,
          headers: {
            Authorization: `Bearer ${token}`,
            ...(body ? { 'Content-Type': 'application/json' } : {}),
          },
          body: body ? JSON.stringify(body) : undefined,
        })
      } catch (error) {
        if (error.name === 'AbortError') throw error
        throw new Error("Server bilan bog'lanib bo'lmadi")
      }

      const data = await res.json().catch(() => ({}))

      if (res.status === 401) {
        toast.error('Sessiya tugadi, qaytadan kiring', { toastId: 'session-ended' })
        dispatch(logout())
        const error = new Error(data.message)
        // the toast is already shown, callers do not show this error again
        error.silent = true
        throw error
      }
      if (!res.ok) {
        throw new Error(data.message || 'Xatolik yuz berdi')
      }
      return data
    },
    [token, dispatch],
  )
}
