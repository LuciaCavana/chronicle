import { useLanguage } from '../../i18n/useLanguage'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { useAuth } from '../../contexts/useAuth'
import { authService } from '../../services/authService'
import { errorEnlaceAuth } from '../../lib/supabase'
import BackToHome from '../../components/auth/BackToHome'

export default function ResetPassword() {
  const { t } = useLanguage()
  const {
  session,
  loading: verificando,
  isPasswordRecovery,
  finishPasswordRecovery,
  } = useAuth()
  const navigate = useNavigate()

  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading || !session || !isPasswordRecovery) return

    setError('')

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
      const { error: authError } =
        await authService.updatePassword(password)

      if (authError) {
        setError(mensajeErrorContrasena(t, authError.code))
        return
      }
      finishPasswordRecovery()
      const { error: logoutError } =
        await authService.logout()

      if (logoutError) {
        setError(
          t('auth.logoutError')
        )
        return
      }

      navigate('/login', { replace: true })
    } catch {
      setError(t('auth.serverError'))
    } finally {
      setLoading(false)
    }
  }

  if (verificando) {
    return (
      <AuthLayout>
        <BackToHome />
        {/* Contenido actual de la pantalla */}
        <p>{t('auth.checkingLink')}</p>
      </AuthLayout>
    )
  }
if (session && !isPasswordRecovery) {
  return (
    <AuthLayout>
      <BackToHome />
      <h2>{t('auth.unrecognizedLink')}</h2>
      <p>
        {t('auth.unrecognizedDescription')}
      </p>
      <Link className="auth-link" to="/forgot-password">
        {t('auth.requestLink')}
      </Link>
    </AuthLayout>
  )
}

  if (!session) {
    return (
      <AuthLayout>
        <BackToHome />
        <h2>{t('auth.unavailableLink')}</h2>
        <p>
          {errorEnlaceAuth === 'otp_expired'
            ? t('auth.expiredLink')
            : t('auth.invalidLink')}
        </p>

        <Link className="auth-link" to="/forgot-password">
          {t('auth.requestLink')}
        </Link>
      </AuthLayout>
    )
  }

  return (
    <AuthLayout>
      <BackToHome />
      <form onSubmit={handleSubmit}>
        <h2>{t('auth.newPassword')}</h2>

        <label htmlFor="password">
          {t('auth.newPassword')}
        </label>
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

        <button type="submit" disabled={loading}>
          {loading ? t('auth.updating') : t('auth.savePassword')}
        </button>
      </form>
    </AuthLayout>
  )
}

function mensajeErrorContrasena(t: ReturnType<typeof useLanguage>['t'], codigo?: string) {
  switch (codigo) {
    case 'same_password':
      return t('auth.samePassword')
    case 'weak_password':
      return t('auth.weakPassword')
    case 'session_not_found':
    case 'session_expired':
      return t('auth.expiredRecovery')
    case 'over_request_rate_limit':
      return t('auth.rateAttempts')
    default:
      return t('auth.updateError')
  }
}
