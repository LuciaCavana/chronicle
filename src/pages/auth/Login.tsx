import { useLanguage } from '../../i18n/useLanguage'
import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'
import AuthLayout from '../../components/auth/AuthLayout'
import { useAuth } from '../../contexts/useAuth'
import { authService } from '../../services/authService'
import { FaDiscord } from 'react-icons/fa'
import { FcGoogle } from 'react-icons/fc'


export default function Login() {
  const { t } = useLanguage()
  const { session } = useAuth()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (loading) return

    setError('')
    setLoading(true)

    try {
      const { error: authError } = await authService.login(
        email,
        password
      )

      if (authError) {
        setError(
          t('auth.invalidCredentials')
        )
        return
      }

      setPassword('')
    } catch {
      setError(t('auth.serverError'))
    } finally {
      setLoading(false)
    }
  }

  if (session) {
    return <Navigate to="/home" replace />
  }

async function handleGoogleLogin() {
  setError('')

  try {
    const { error: authError } =
      await authService.loginWithGoogle()

    if (authError) {
      setError(t('auth.googleError'))
    }
  } catch {
    setError(t('auth.googleConnection'))
  }
}
async function handleDiscordLogin() {
  setError('')

  try {
    const { error: authError } =
      await authService.loginWithDiscord()

    if (authError) {
      setError(t('auth.discordError'))
    }
  } catch {
    setError(t('auth.discordConnection'))
  }
}

  return (
    <AuthLayout>
      <form onSubmit={handleLogin}>
        <h2>{t('auth.login')}</h2>
        
      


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
          autoComplete="current-password"
          required
        />

        {error && (
          <div className="mensaje error" role="alert">
            {error}
          </div>
        )}

        <button type="submit" disabled={loading}>
          {loading ? t('auth.signingIn') : t('auth.login')}
        </button>
                  
    <div className="social-login">
      <button
        type="button"
        className="discord-login-button"
        onClick={handleDiscordLogin}
        aria-label={t('auth.discord')}
      >
        <FaDiscord size={28} />
      </button>

      <button
        type="button"
        className="google-login-button"
        onClick={handleGoogleLogin}
        aria-label={t('auth.google')}
      >
        <FcGoogle size={28} />
      </button>
    </div>
        

        <div className="auth-links">
          <Link to="/forgot-password">
            {t('auth.forgot')}
          </Link>

          <p>
            {t('auth.noAccount')}{' '}
            <Link to="/register">
              {t('auth.createAccount')}
            </Link>
          </p>
        </div>

      </form>
    </AuthLayout>
  )
}
