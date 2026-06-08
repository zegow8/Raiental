'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      })

      const data = await res.json()

      if (res.ok) {
        if (data.role === 'ADMIN') {
          window.location.href = '/dashboard/admin'
        } else {
          window.location.href = '/dashboard/user'
        }
      } else {
        setError(data.error || 'Login gagal')
      }
    } catch (err) {
      setError('Gagal koneksi ke server')
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#fff2f2] flex items-center justify-center px-4">
      <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] p-8 w-full max-w-md">
        <div className="text-center mb-6">
          <h1 className="text-3xl font-bold text-[#800000]">Raiental</h1>
          <p className="text-gray-500 mt-1">Sewa aplikasi dan game premium mudah & aman</p>
        </div>
        
        <h2 className="text-xl font-semibold text-center text-gray-700 mb-6">Login ke Akun</h2>
        
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-600 p-3 rounded-xl mb-4 text-sm font-medium">
            {error}
          </div>
        )}
        
        <form onSubmit={handleSubmit}>
          <div className="mb-4">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
            <input
              type="email"
              placeholder="user@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-800 font-medium"
              required
            />
          </div>
          
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-800 font-medium"
              required
            />
          </div>
          
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#800000] text-white py-3 rounded-xl font-bold hover:bg-[#600000] disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
          >
            {loading ? '⏳ Memproses...' : '🚀 Login'}
          </button>
        </form>
        
        <p className="text-center mt-6 text-sm text-gray-500">
          Belum punya akun?{' '}
          <Link href="/register" className="text-[#800000] font-semibold hover:underline">
            Daftar Sekarang
          </Link>
        </p>
      </div>
    </div>
  )
}