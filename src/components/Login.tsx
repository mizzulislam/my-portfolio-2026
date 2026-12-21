import { useState } from 'react'
import React from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { cmsAdminRoleMessage, hasPortfolioAdminAccess } from '../lib/adminAccess'
import { useDocumentSeo, SITE_NAME } from '../lib/seo'
import { motion } from 'motion/react'
import { Lock, Mail, ChevronRight, LayoutDashboard, AlertCircle } from 'lucide-react'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()

  useDocumentSeo({
    title: `Login CMS — ${SITE_NAME}`,
    description: `Halaman masuk administrator ${SITE_NAME}.`,
    path: '/login',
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

  return (
    <div className="min-h-screen bg-[#020617] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-800 rounded-full blur-[120px]" />
      </div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="max-w-md w-full bg-slate-900/40 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] p-8 md:p-12 shadow-2xl relative z-10"
      >
        <div className="flex flex-col items-center mb-10 text-center">
          <div className="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center shadow-xl shadow-blue-500/20 mb-6">
            <LayoutDashboard className="text-white" size={32} />
          </div>
          <h1 className="text-3xl font-black text-white tracking-tighter uppercase mb-2">Login Terminal</h1>
          <p className="text-slate-400 text-xs font-bold tracking-[0.2em] uppercase">Administrator Authentication</p>
        </div>

        {error && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="mb-6 p-4 rounded-2xl bg-red-500/10 border border-red-500/20 text-red-300 text-xs font-semibold text-center flex items-center justify-center gap-2"
          >
            <AlertCircle size={16} className="text-red-400 shrink-0" />
            <span>{error}</span>
          </motion.div>
        )}

        <form onSubmit={handleLogin} className="space-y-6">
          <div className="space-y-2">
            <label htmlFor="cms-email" className="text-xs font-semibold uppercase tracking-wider text-blue-400 ml-2">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                id="cms-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={e => setEmail(e.target.value)}
                placeholder="admin@example.com"
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-slate-600 text-sm"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label htmlFor="cms-password" className="text-xs font-semibold uppercase tracking-wider text-blue-400 ml-2">Encrypted Password</label>
            <div className="relative">
              <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-500" size={18} />
              <input 
                id="cms-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-14 pr-6 py-4 text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-all placeholder:text-slate-600 text-sm"
              />
            </div>
          </div>

          <button 
            type="submit"
            disabled={loading}
            className="w-full min-h-[44px] bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-black uppercase text-xs tracking-[0.2em] py-4 rounded-2xl shadow-xl shadow-blue-500/20 transition-all flex items-center justify-center gap-3 group cursor-pointer disabled:opacity-50"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white/20 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                Initiate Session
                <ChevronRight className="group-hover:translate-x-1 transition-transform" size={18} />
              </>
            )}
          </button>
        </form>

        <div className="mt-10 pt-8 border-t border-white/5 text-center">
          <p className="text-xs font-medium text-slate-400 tracking-wider">
            Restricted System. Unauthorized access will be logged.
          </p>
        </div>
      </motion.div>
    </div>
  )
}
