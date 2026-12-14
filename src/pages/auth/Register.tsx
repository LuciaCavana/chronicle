import { useLanguage } from '../../i18n/useLanguage'

import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { useAuth } from '../../contexts/useAuth'
import { authService } from '../../services/authService'

export default function Register() {
  const { t } = useLanguage()
  const { session } = useAuth()

  const [nombre, setNombre] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    setError('')
    setMensaje('')

    const nombreLimpio = nombre.trim()

    if (!nombreLimpio || nombreLimpio.length > 80) {
      setError(t('auth.nameInvalid'))
      return
    }

    const usuarioLimpio = username.trim().toLowerCase()
    if (usuarioLimpio && !/^[a-z0-9_]{3,30}$/.test(usuarioLimpio)) {
      setError(t('auth.usernameInvalid'))
      return
    }

    if (password.length < 8) {
      setError(t('auth.passwordMin'))
      return
    }

    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch'))
      return
    }

    setLoading(true)

    try {
      const { error: authError } = await authService.register(
        nombreLimpio,
        email,
        password,
        usuarioLimpio
      )

      if (authError) {
        setError(authError.message.includes('Database error') ? t('auth.profileError') : t('auth.registerError'))
        return
      }

      setPassword('')
      setConfirmPassword('')
      setMensaje(
        t('auth.registerSuccess')
      )
    } catch {
      setError(t('auth.serverError'))
    } finally {
      setLoading(false)
    }
  }

  if (session) {
    return <Navigate to="/home" replace />
  }

  return (
    <AuthLayout>
      <form onSubmit={handleRegister}>
        <h2>{t('auth.createAccount')}</h2>

        <label htmlFor="nombre">{t('auth.displayName')}</label>
        <input
          id="nombre"
          type="text"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          maxLength={80}
          autoComplete="nickname"
          required
        />

        <label htmlFor="username">{t('auth.optionalUsername')}</label>
        <input
          id="username"
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
          maxLength={30}
          autoComplete="username"
          placeholder={t('auth.usernamePlaceholder')}
        />

        <small>{t('auth.usernameHelp')}</small>

        <label htmlFor="email">{t('auth.email')}</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        <label htmlFor="password">{t('auth.password')}</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          minLength={8}
          autoComplete="new-password"
          required
        />

        <label htmlFor="confirmPassword">
          {t('auth.confirmPassword')}
        </label>
        <input
          id="confirmPassword"
          type="password"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          autoComplete="new-password"
          required
        />

        {error && (
          <div className="mensaje error" role="alert">
            {error}
          </div>
        )}

        {mensaje && (
          <div className="mensaje exito" role="status">
            {mensaje}
          </div>
        )}

        <button type="submit" disabled={loading}>
          {loading ? t('auth.registering') : t('auth.createAccount')}
        </button>

        <p>{t('auth.hasAccount')}</p>

        <Link className="auth-link" to="/login">
          {t('auth.login')}
        </Link>
      </form>
    </AuthLayout>
  )
}
