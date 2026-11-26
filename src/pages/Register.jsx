import { useState } from 'react'
import { PiEye, PiEyeSlash } from 'react-icons/pi'
import { useDispatch, useSelector } from 'react-redux'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import AuthLayout from '../components/AuthLayout'
import { API_URL } from '../config'
import FieldError from '../components/FieldError'
import { setUser } from '../redux/userSlice'


// every text input of the form is described here and rendered with map()
const fields = [
  { name: 'email', label: 'Email', type: 'email', placeholder: 'ism@example.com', autoComplete: 'email' },
  { name: 'fullName', label: "To'liq ism", type: 'text', placeholder: 'Aziz Karimov', autoComplete: 'name' },
  { name: 'username', label: 'Username', type: 'text', placeholder: 'aziz_karimov', autoComplete: 'username' },
]

function validate(form) {
  const errors = {}
  if (!form.email) errors.email = 'Email kiriting'
  if (!form.fullName) errors.fullName = "To'liq ismingizni kiriting"
  if (!form.username) errors.username = 'Username kiriting'
  if (!form.password) errors.password = 'Parol kiriting'
  else if (form.password.length < 6) errors.password = "Parol kamida 6 ta belgidan iborat bo'lsin"
  return errors
}

function Register() {
  const [form, setForm] = useState({
    email: '',
    fullName: '',
    username: '',
    password: '',
  })
  const [errors, setErrors] = useState({})
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)

  const token = useSelector((state) => state.user.token)
  const dispatch = useDispatch()
  const navigate = useNavigate()

  // one handler for every input: input "name" must match the key in form
  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    // the error of this field disappears as soon as the user starts typing
    setErrors({ ...errors, [e.target.name]: '' })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    const newErrors = validate(form)
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    try {
      setLoading(true)

      const res = await fetch(`${API_URL}/users/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      const data = await res.json()

      // fetch does not throw on 400/500, so we check res.ok ourselves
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
    <AuthLayout title="Akkaunt yarating" subtitle="Bir daqiqada ro'yxatdan o'ting.">
      <form onSubmit={handleSubmit} noValidate className="mt-8 flex flex-col gap-5">
        {fields.map((field) => (
          <div key={field.name} className="flex flex-col gap-2">
            <label htmlFor={field.name} className="text-sm font-medium">
              {field.label}
            </label>
            <input
              id={field.name}
              name={field.name}
              type={field.type}
              placeholder={field.placeholder}
              autoComplete={field.autoComplete}
              aria-invalid={Boolean(errors[field.name])}
              className={`input input-lg w-full text-base ${errors[field.name] ? 'input-error' : ''}`}
              value={form[field.name]}
              onChange={handleChange}
            />
            <FieldError message={errors[field.name]} />
          </div>
        ))}

        <div className="flex flex-col gap-2">
          <label htmlFor="password" className="text-sm font-medium">
            Parol
          </label>
          <div className={`input input-lg w-full text-base ${errors.password ? 'input-error' : ''}`}>
            <input
              id="password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              placeholder="Kamida 6 ta belgi"
              autoComplete="new-password"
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
          {loading ? 'Yuborilmoqda' : "Ro'yxatdan o'tish"}
        </button>
      </form>

      {/* second way: a clear button to the other auth page */}
      <div className="mt-8 flex items-center gap-4 border-t border-base-300 pt-6">
        <p className="text-base-content/70">Akkauntingiz bormi?</p>
        <Link
          to="/login"
          className="btn btn-outline ml-auto transition-transform active:scale-[0.98]"
        >
          Kirish
        </Link>
      </div>
    </AuthLayout>
  )
}

export default Register
