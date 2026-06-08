'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function UserProfilePage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    fetchUser()
  }, [])

  const fetchUser = async () => {
    const res = await fetch('/api/user/me')
    if (res.ok) {
      const data = await res.json()
      setUser(data)
      setUsername(data.username)
      setEmail(data.email)
    }
  }

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage('')
    setError('')

    const res = await fetch('/api/user/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email })
    })

    const data = await res.json()

    if (res.ok) {
      setMessage('Profile berhasil diupdate!')
      fetchUser()
    } else {
      setError(data.error || 'Gagal update profile')
    }
    setLoading(false)
  }

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault()
    if (newPassword !== confirmPassword) {
      setError('Password baru tidak cocok!')
      return
    }

    if (newPassword.length < 6) {
      setError('Password minimal 6 karakter!')
      return
    }

    setLoading(true)
    setMessage('')
    setError('')

    const res = await fetch('/api/user/change-password', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ currentPassword, newPassword })
    })

    const data = await res.json()

    if (res.ok) {
      setMessage('Password berhasil diubah!')
      setCurrentPassword('')
      setNewPassword('')
      setConfirmPassword('')
    } else {
      setError(data.error || 'Gagal ubah password')
    }
    setLoading(false)
  }

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff2f2]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#800000]"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fff2f2] flex flex-col">
      {/* Navbar - maroon dengan soft shadow */}
      <nav className="bg-[#800000] px-6 py-4 flex justify-between items-center sticky top-0 z-10 shadow-[0_12px_25px_-8px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.back()}
            className="text-white/80 hover:text-white transition-colors flex items-center gap-2 text-lg"
          >
            ← Kembali
          </button>
          <h1 className="text-xl font-bold text-white">Raiental - Profile</h1>
        </div>
        <button
          onClick={() => router.push('/dashboard/user')}
          className="bg-white/20 hover:bg-white/30 text-white px-5 py-2 rounded-xl font-medium transition-all backdrop-blur-sm"
        >
          Dashboard
        </button>
      </nav>

      <div className="flex-1 container mx-auto px-4 py-8 max-w-2xl">
        {/* Profile Info */}
        <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] mb-6 overflow-hidden">
          <div className="p-5 border-b border-[#800000]/10">
            <h2 className="text-xl font-bold text-[#800000]">👤 Informasi Akun</h2>
          </div>
          <div className="p-5">
            <div className="flex items-center gap-5">
              <div className="w-20 h-20 bg-[#800000]/10 rounded-full flex items-center justify-center text-3xl text-[#800000] font-bold">
                {user.username?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div>
                <p className="text-gray-500 text-sm">Email terverifikasi</p>
                <p className="text-sm text-green-600 font-medium">✓ {user.email}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Edit Profile Form */}
        <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] mb-6 overflow-hidden">
          <div className="p-5 border-b border-[#800000]/10">
            <h2 className="text-xl font-bold text-[#800000]">✏️ Edit Profile</h2>
          </div>
          <form onSubmit={handleUpdateProfile} className="p-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Username</label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-800 font-medium"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-800 font-medium"
                required
              />
            </div>
            {message && (
              <div className="bg-green-50 text-green-700 p-3 rounded-xl border border-green-200 text-sm font-medium">{message}</div>
            )}
            {error && (
              <div className="bg-red-50 text-red-600 p-3 rounded-xl border border-red-200 text-sm font-medium">{error}</div>
            )}
            <button
              type="submit"
              disabled={loading}
              className="bg-[#800000] text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-[#600000] disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
            >
              {loading ? '⏳ Menyimpan...' : '💾 Simpan Perubahan'}
            </button>
          </form>
        </div>

        {/* Change Password Form */}
        <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-hidden">
          <div className="p-5 border-b border-[#800000]/10">
            <h2 className="text-xl font-bold text-[#800000]">🔒 Ubah Password</h2>
          </div>
          <form onSubmit={handleChangePassword} className="p-5 space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Password Saat Ini</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-800 font-medium"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Password Baru</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-800 font-medium"
                required
              />
              <p className="text-xs text-gray-400 mt-1">Minimal 6 karakter</p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1">Konfirmasi Password Baru</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-800 font-medium"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="bg-[#800000] text-white px-6 py-2.5 rounded-xl font-semibold hover:bg-[#600000] disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg"
            >
              {loading ? '⏳ Memproses...' : '🔄 Ubah Password'}
            </button>
          </form>
        </div>
      </div>

      {/* ========== FOOTER - KOTAK BERBAYANG ========== */}
      <div className="max-w-7xl mx-auto w-full px-6 pt-6 pb-8">
        <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] p-6 text-center">
          <p className="text-gray-600 font-medium">Butuh bantuan? Hubungi developer</p>
          
          <div className="flex justify-center gap-6 mt-4">
            <a
              href="https://instagram.com/eddlyaa__"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#800000]/10 hover:bg-[#800000]/20 p-3 rounded-full transition-all duration-300 hover:scale-110"
            >
              <svg className="w-6 h-6 text-[#800000]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069z"/>
              </svg>
            </a>
            <a
              href="https://wa.me/6281547184307"
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#800000]/10 hover:bg-[#800000]/20 p-3 rounded-full transition-all duration-300 hover:scale-110"
            >
              <svg className="w-6 h-6 text-[#800000]" fill="currentColor" viewBox="0 0 24 24">
                <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.563 1.098 3.677l-1.267 3.881 3.967-1.177c1.049.567 2.222.862 3.417.861 3.181 0 5.767-2.586 5.768-5.766.002-3.18-2.585-5.766-5.767-5.766z"/>
              </svg>
            </a>
          </div>

          <p className="text-gray-400 text-xs mt-5">
            © 2026 Raiental. All rights deserved.
          </p>
        </div>
      </div>
    </div>
  )
}