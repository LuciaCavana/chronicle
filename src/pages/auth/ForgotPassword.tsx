import { useLanguage } from '../../i18n/useLanguage'

import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { authService } from '../../services/authService'

export default function ForgotPassword() {
  const { t } = useLanguage()
  const [email, setEmail] = useState('')
  const [error, setError] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    setError('')
    setMensaje('')
    setLoading(true)

    try {
      const { error: authError } =
        await authService.forgotPassword(email)

        if (authError) {
        console.error('Error de recuperación:', {
        message: authError.message,
        status: authError.status,
        code: authError.code,
      })

      setError(
        authError.status === 429
          ? t('auth.rateEmail')
          : t('auth.requestError')
      )
      return
    }

      setMensaje(
        t('auth.recoverySent')
      )
    } catch {
      setError(t('auth.serverError'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit}>
        <h2>{t('auth.recover')}</h2>

        <p>
          {t('auth.recoverDescription')}
        </p>

        <label htmlFor="email">{t('auth.email')}</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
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
          {loading ? t('auth.sending') : t('auth.sendLink')}
        </button>

        <Link className="auth-link" to="/login">
          {t('auth.backLogin')}
        </Link>
      </form>
    </AuthLayout>
  )
}
