import { useState } from 'react'
import { PiEye, PiEyeSlash } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import AuthLayout from '../components/AuthLayout'
import { API_URL } from '../config'
import FieldError from '../components/FieldError'
import { setUser } from '../redux/userSlice'


function validate(form) {
  const errors = {}
  if (!form.login) errors.login = 'Username yoki email kiriting'
  if (!form.password) errors.password = 'Parol kiriting'
  return errors
}

function Login() {
  const [form, setForm] = useState({
    login: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const token = useSelector((state) => state.user.token)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const newErrors = validate(form)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    try {
      setLoading(true)

      const res = await fetch(`${API_URL}/users/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()

      if (!res.ok) {
        return toast.error(data.message)
      }

      // save both the user and the token: the token is sent with protected requests
      dispatch(setUser({ user: data.user, token: data.token }))
      toast.success(data.message)
      navigate('/')
    } catch (error) {
      console.error(error)
      toast.error("Server bilan bog'lanib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }

  // already logged in: go straight to the home page
  if (token) return <Navigate to="/" replace />

  return (
    <AuthLayout title="Qaytganingizdan xursandmiz" subtitle="Akkauntingizga kiring.">
      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
        <div className="flex flex-col gap-2">
          <label htmlFor="login" className="text-sm font-medium">
            Username yoki email
          </label>
          <input
            id="login"
            name="login"
            type="text"
            placeholder="aziz_karimov"
            autoComplete="username"
            aria-invalid={Boolean(errors.login)}
            className={`input input-lg w-full text-base ${errors.login ? 'input-error' : ''}`}
            value={form.login}
            onChange={handleChange}
          />
          <FieldError message={errors.login} />
        </div>

        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-sm font-medium">
            Parol
          </label>
          <div className={`input input-lg w-full text-base ${errors.password ? 'input-error' : ''}`}>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Parolingiz"
              autoComplete="current-password"
              aria-invalid={Boolean(errors.password)}
              className="grow"
              value={form.password}
              onChange={handleChange}
            />
            <button
              type="button"
              className="cursor-pointer text-xl text-base-content/70 transition-colors hover:text-base-content"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? 'Parolni yashirish' : "Parolni ko'rsatish"}
            >
              {showPassword ? <PiEyeSlash /> : <PiEye />}
            </button>
          </div>
          <FieldError message={errors.password} />
        </div>

        <button
          type="submit"
          className="btn btn-primary btn-lg mt-2 w-full text-base transition-transform active:scale-[0.98]"
          disabled={loading}
        >
          {loading && <span className="loading loading-spinner loading-sm"></span>}
          {loading ? 'Tekshirilmoqda' : 'Kirish'}
        </button>
      </form>

      {/* second way: a clear button to the other auth page */}
      <div className="mt-8 flex items-center gap-4 border-t border-base-300 pt-6">
        <p className="text-base-content/70">Akkauntingiz yo'qmi?</p>
        <Link
          to="/register"
          className="btn btn-outline ml-auto transition-transform active:scale-[0.98]"
        >
          Ro'yxatdan o'tish
        </Link>
      </div>
    </AuthLayout>
  )
}

export default Login
