import { useState } from 'react'
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { cmsAdminRoleMessage, hasPortfolioAdminAccess } from '../lib/adminAccess'
import { useDocumentSeo, SITE_NAME } from '../lib/seo'
import { AccessPanel } from './admin/AccessPanel'
import { Button } from './ui/button'
import { Input } from './ui/input'
import { AlertCircle, ArrowRight, Eye, EyeOff } from 'lucide-react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const navigate = useNavigate()

  useDocumentSeo({
    title: `Masuk CMS — ${SITE_NAME}`,
    description: `Halaman masuk administrator ${SITE_NAME}.`,
    path: '/login',
    lang: 'id',
    noindex: true,
  })

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        const message = error.message.toLowerCase()
        if (error.code === 'invalid_credentials' || message.includes('invalid login credentials')) {
          setError('Email atau kata sandi keliru.')
        } else if (error.code === 'email_not_confirmed' || message.includes('email not confirmed')) {
          setError('Konfirmasi email akun Anda sebelum login.')
        } else {
          setError('Login gagal. Silakan coba lagi.')
        }
        return
      }

      if (!hasPortfolioAdminAccess(data.user)) {
        setError(cmsAdminRoleMessage)
        setPassword('')
        await supabase.auth.signOut({ scope: 'local' }).catch(() => {})
        return
      }

      navigate('/admin', { replace: true })
    } catch {
      setError('Layanan login belum bisa dihubungi. Silakan coba lagi.')
    } finally {
      setLoading(false)
    }
  }

  const fieldClass = 'h-12 px-4 text-base focus:border-ring focus-visible:ring-2 focus-visible:ring-ring/25'

  return (
    <AccessPanel title="Masuk admin">
      <form onSubmit={handleLogin} className="space-y-5">
        <div className="space-y-2">
          <label htmlFor="cms-email" className="block text-sm font-medium">Email</label>
          <Input
            id="cms-email"
            name="email"
            type="email"
            autoComplete="username"
            required
            value={email}
            onChange={e => setEmail(e.target.value)}
            placeholder="nama@contoh.com"
            className={fieldClass}
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="cms-password" className="block text-sm font-medium">Kata sandi</label>
          <div className="relative">
            <Input
              id="cms-password"
              name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={e => setPassword(e.target.value)}
              className={`${fieldClass} pr-12`}
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
              onClick={() => setShowPassword(visible => !visible)}
              className="absolute right-0.5 top-0.5 size-11 text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? <EyeOff aria-hidden /> : <Eye aria-hidden />}
            </Button>
          </div>
        </div>

        {error && (
          <div role="alert" className="flex items-start gap-2 rounded-lg bg-status-danger-bg p-3 text-sm text-status-danger-fg">
            <AlertCircle aria-hidden size={16} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}

        <Button
          type="submit"
          loading={loading}
          className="group h-12 w-full text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card dark:bg-[color-mix(in_srgb,var(--primary),black_20%)] dark:hover:bg-[color-mix(in_srgb,var(--primary),black_28%)]"
        >
          {loading ? 'Sedang masuk…' : 'Masuk'}
          {!loading && <ArrowRight aria-hidden className="motion-safe:transition-transform motion-safe:group-hover:translate-x-1" />}
        </Button>
      </form>
    </AccessPanel>
  )
}
