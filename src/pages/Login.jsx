import { useState } from 'react'
import { PiEye, PiEyeSlash } from 'react-icons/pi'
import { useDispatch } from 'react-redux'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import AuthLayout from '../components/AuthLayout'
import FieldError from '../components/FieldError'
import { setUser } from '../redux/userSlice'

const API_URL = import.meta.env.VITE_API_URL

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

      dispatch(setUser(data.user))
      toast.success(data.message)
      navigate('/')
    } catch (error) {
      console.error(error)
      toast.error("Server bilan bog'lanib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }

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

      <p className="mt-8 text-base-content/70">
        Akkauntingiz yo'qmi?{' '}
        <Link to="/register" className="font-medium text-primary hover:underline">
          Ro'yxatdan o'tish
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Login
