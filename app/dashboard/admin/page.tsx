'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

type TabType = 'dashboard' | 'kelolaProduk' | 'kelolaPesanan'

interface Product {
  id: string
  name: string
  category: string
  pricePerHour: number
  pricePerDay: number
  pricePerWeek: number
  pricePerMonth: number
  accessLink: string
  thumbnail: string
  description: string
}

interface User {
  id: string
  username: string
  email: string
  role: string
}

interface Rental {
  id: string
  quantity: number
  durationType: string
  totalPrice: number
  status: string
  paymentMethod: string
  startDate: string | null
  endDate: string | null
  createdAt: string
  user: {
    username: string
    email: string
  }
  product: {
    name: string
    thumbnail: string
  }
}

export default function AdminDashboard() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [admin, setAdmin] = useState<any>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [pendingRentals, setPendingRentals] = useState<Rental[]>([])
  const [allRentals, setAllRentals] = useState<Rental[]>([])
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [showProductModal, setShowProductModal] = useState(false)
  const [loading, setLoading] = useState(false)
  const [stats, setStats] = useState({
    totalUsers: 0,
    totalIncome: 0,
    totalOrders: 0,
    totalActive: 0,
    totalExpired: 0,
    totalPending: 0
  })

  useEffect(() => {
    checkAuth()
  }, [])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/user/me')
      if (!res.ok) {
        router.replace('/login')
        return
      }
      const data = await res.json()
      if (data.role !== 'ADMIN') {
        router.replace('/dashboard/user')
        return
      }
      setAdmin(data)
      setIsLoading(false)
      loadProducts()
      loadUsers()
      loadStats()
      loadRentals()
    } catch (error) {
      router.replace('/login')
    }
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/login')
  }

  const loadProducts = async () => {
    const res = await fetch('/api/products')
    const data = await res.json()
    setProducts(data)
  }

  const loadUsers = async () => {
    const res = await fetch('/api/admin/users')
    if (res.ok) {
      const data = await res.json()
      setUsers(data)
    }
  }

  const loadStats = async () => {
    const res = await fetch('/api/admin/stats')
    if (res.ok) {
      const data = await res.json()
      setStats(data)
    }
  }

  const loadRentals = async () => {
    const res = await fetch('/api/admin/rentals')
    if (res.ok) {
      const data = await res.json()
      setPendingRentals(data.pending || [])
      setAllRentals(data.all || [])
    }
  }

  const confirmRental = async (rentalId: string) => {
    if (!confirm('Konfirmasi pesanan ini? Setelah dikonfirmasi, user akan mendapatkan link akses.')) return
    
    const res = await fetch(`/api/rentals/${rentalId}/confirm`, {
      method: 'POST'
    })
    
    if (res.ok) {
      const data = await res.json()
      alert(data.message || 'Pesanan berhasil dikonfirmasi!')
      loadRentals()
      loadStats()
    } else {
      alert('Gagal konfirmasi pesanan')
    }
  }

  const uploadFile = async (file: File): Promise<string> => {
    const formData = new FormData()
    formData.append('file', file)

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: formData
    })

    const data = await res.json()
    if (!res.ok) throw new Error(data.error)
    return data.url
  }

  const createProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setLoading(true)

    const form = e.currentTarget
    const formData = new FormData(form)

    const name = formData.get('name') as string
    const category = formData.get('category') as string
    const pricePerHour = parseInt(formData.get('pricePerHour') as string) || 0
    const pricePerDay = parseInt(formData.get('pricePerDay') as string)
    const pricePerWeek = parseInt(formData.get('pricePerWeek') as string)
    const pricePerMonth = parseInt(formData.get('pricePerMonth') as string)
    const accessLink = formData.get('accessLink') as string
    const description = formData.get('description') as string
    const thumbnailFile = formData.get('thumbnail') as File

    if (!thumbnailFile || thumbnailFile.size === 0) {
      alert('Pilih file thumbnail')
      setLoading(false)
      return
    }

    try {
      const thumbnail = await uploadFile(thumbnailFile)

      const res = await fetch('/api/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, category, pricePerHour, pricePerDay, pricePerWeek, pricePerMonth,
          accessLink, thumbnail, description
        })
      })

      if (res.ok) {
        alert('Produk berhasil ditambahkan!')
        form.reset()
        loadProducts()
        setShowProductModal(false)
        setEditingProduct(null)
      } else {
        const error = await res.json()
        alert(error.error || 'Gagal menambah produk')
      }
    } catch (error) {
      alert('Terjadi kesalahan saat upload')
    } finally {
      setLoading(false)
    }
  }

  const updateProduct = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (!editingProduct) return

    setLoading(true)
    const form = e.currentTarget
    const formData = new FormData(form)

    const name = formData.get('name') as string
    const category = formData.get('category') as string
    const pricePerHour = parseInt(formData.get('pricePerHour') as string) || 0
    const pricePerDay = parseInt(formData.get('pricePerDay') as string)
    const pricePerWeek = parseInt(formData.get('pricePerWeek') as string)
    const pricePerMonth = parseInt(formData.get('pricePerMonth') as string)
    const accessLink = formData.get('accessLink') as string
    const description = formData.get('description') as string
    const thumbnailFile = formData.get('thumbnail') as File

    try {
      let thumbnail = editingProduct.thumbnail

      if (thumbnailFile && thumbnailFile.size > 0) {
        thumbnail = await uploadFile(thumbnailFile)
      }

      const res = await fetch(`/api/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name, category, pricePerHour, pricePerDay, pricePerWeek, pricePerMonth,
          accessLink, thumbnail, description
        })
      })

      if (res.ok) {
        alert('Produk berhasil diupdate!')
        setEditingProduct(null)
        setShowProductModal(false)
        loadProducts()
      } else {
        const error = await res.json()
        alert(error.error || 'Gagal update produk')
      }
    } catch (error) {
      alert('Terjadi kesalahan')
    } finally {
      setLoading(false)
    }
  }

  const deleteProduct = async (id: string) => {
    if (!confirm('Yakin hapus produk ini?')) return

    const res = await fetch(`/api/products/${id}`, {
      method: 'DELETE'
    })

    if (res.ok) {
      alert('Produk dihapus')
      loadProducts()
    } else {
      alert('Gagal hapus produk')
    }
  }

  const openCreateModal = () => {
    setEditingProduct(null)
    setShowProductModal(true)
  }

  const openEditModal = (product: Product) => {
    setEditingProduct(product)
    setShowProductModal(true)
  }

  const closeModal = () => {
    setShowProductModal(false)
    setEditingProduct(null)
  }

  const formatRupiah = (number: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(number)
  }

  const formatDateTime = (date: string | null | undefined) => {
    if (!date) return '-'
    return new Date(date).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getDurationLabel = (durationType: string): string => {
    switch (durationType) {
      case 'per_hour': return 'Per Jam'
      case 'per_day': return 'Per Hari'
      case 'per_week': return 'Per Minggu'
      case 'per_month': return 'Per Bulan'
      default: return 'Per Minggu'
    }
  }

  const getPaymentLabel = (method: string): string => {
    switch (method) {
      case 'shopeepay': return 'ShopeePay'
      case 'bank': return 'Transfer Bank'
      case 'qris': return 'QRIS'
      case 'gopay': return 'GoPay'
      case 'ovo': return 'OVO'
      case 'dana': return 'DANA'
      default: return 'Transfer Bank'
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'MENUNGGU_KONFIRMASI':
        return <span className="px-3 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-700">Menunggu Konfirmasi</span>
      case 'AKTIF':
        return <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-700">Aktif</span>
      case 'KADALUARSA':
        return <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700">Kadaluarsa</span>
      default:
        return <span className="px-3 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700">{status}</span>
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff2f2]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#800000]"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fff2f2] flex flex-col">
      {/* ========== NAVBAR SIMPLE ========== */}
      <nav className="bg-[#800000] px-6 py-4 flex justify-between items-center sticky top-0 z-10 shadow-[0_12px_25px_-8px_rgba(0,0,0,0.5)]">
        <div className="flex items-center gap-3">
          <span className="text-3xl">🎮</span>
          <h1 className="text-2xl font-bold text-white tracking-wide">Raiental - Panel Admin</h1>
        </div>
        <button
          onClick={handleLogout}
          className="bg-black/40 hover:bg-black/60 backdrop-blur-sm px-5 py-2 rounded-lg font-semibold text-white transition-all hover:scale-105"
        >
          Logout
        </button>
      </nav>

      {/* Tabs */}
      <div className="flex border-b border-[#800000]/20 bg-white/40 backdrop-blur-sm px-6 mt-4 mx-6 rounded-t-xl">
        {(['dashboard', 'kelolaProduk', 'kelolaPesanan'] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`py-3 px-8 font-semibold text-lg transition-all relative ${
              activeTab === tab 
                ? 'text-[#800000] border-b-3 border-[#800000]' 
                : 'text-gray-600 hover:text-[#800000]'
            }`}
            style={activeTab === tab ? { borderBottomWidth: '3px' } : {}}
          >
            {tab === 'dashboard' && '📊 Dashboard'}
            {tab === 'kelolaProduk' && '📦 Kelola Produk'}
            {tab === 'kelolaPesanan' && '📜 Kelola Pesanan'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div>
            <h2 className="text-2xl font-bold text-[#800000] mb-6">📊 Dashboard Admin</h2>
            
            {/* Stats Cards */}
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <p className="text-gray-500 text-sm">Total User</p>
                <p className="text-2xl font-bold text-[#800000]">{stats.totalUsers}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <p className="text-gray-500 text-sm">Total Income</p>
                <p className="text-2xl font-bold text-[#800000]">{formatRupiah(stats.totalIncome)}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <p className="text-gray-500 text-sm">Total Orderan</p>
                <p className="text-2xl font-bold text-[#800000]">{stats.totalOrders}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <p className="text-gray-500 text-sm">Aktif</p>
                <p className="text-2xl font-bold text-green-600">{stats.totalActive}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <p className="text-gray-500 text-sm">Kadaluarsa</p>
                <p className="text-2xl font-bold text-red-600">{stats.totalExpired}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <p className="text-gray-500 text-sm">Pending</p>
                <p className="text-2xl font-bold text-yellow-600">{stats.totalPending}</p>
              </div>
            </div>

            {/* Daftar User */}
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] mb-8 overflow-hidden">
              <h3 className="text-xl font-bold p-5 border-b border-[#800000]/15 text-[#800000]">👥 Daftar User</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#800000]/5">
                    <tr>
                      <th className="p-4 text-left font-semibold text-gray-700">Username</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Email</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Role</th>
                    </tr>
                  </thead>
                  <tbody>
                    {users.length === 0 ? (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-gray-400">Belum ada user terdaftar</td>
                      </tr>
                    ) : (
                      users.map((user) => (
                        <tr key={user.id} className="border-b border-gray-100 hover:bg-[#fff2f2] transition-colors">
                          <td className="p-4 font-medium text-gray-800">{user.username}</td>
                          <td className="p-4 text-gray-600">{user.email}</td>
                          <td className="p-4">
                            <span className={`px-3 py-1 rounded-full text-xs font-medium ${user.role === 'ADMIN' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'}`}>
                              {user.role}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Data Peminjaman Aktif */}
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-hidden">
              <h3 className="text-xl font-bold p-5 border-b border-[#800000]/15 text-[#800000]">📋 Data Peminjaman Aktif</h3>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[#800000]/5">
                    <tr>
                      <th className="p-4 text-left font-semibold text-gray-700">User</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Produk</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Mulai</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Berakhir</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Sisa Waktu</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {allRentals.filter(r => r.status === 'AKTIF').length === 0 ? (
                      <tr>
                        <td colSpan={6} className="p-6 text-center text-gray-400">Tidak ada peminjaman aktif</td>
                      </tr>
                    ) : (
                      allRentals.filter(r => r.status === 'AKTIF').map((rental) => {
                        const endDate = rental.endDate ? new Date(rental.endDate) : null
                        const now = new Date()
                        
                        let remaining = ''
                        let remainingDays = 0
                        let remainingHours = 0
                        let isExpired = false
                        
                        if (endDate) {
                          if (endDate > now) {
                            const diffMs = endDate.getTime() - now.getTime()
                            remainingDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
                            remainingHours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
                            remaining = `${remainingDays} hari ${remainingHours} jam`
                          } else {
                            isExpired = true
                            remaining = 'Kadaluarsa'
                          }
                        }
                        
                        return (
                          <tr key={rental.id} className="border-b border-gray-100 hover:bg-[#fff2f2] transition-colors">
                            <td className="p-4 font-medium text-gray-800">{rental.user?.username || '-'}</td>
                            <td className="p-4 text-gray-600">{rental.product?.name || '-'}</td>
                            <td className="p-4 text-sm text-gray-500">{formatDateTime(rental.startDate)}</td>
                            <td className="p-4 text-sm text-gray-500">{formatDateTime(rental.endDate)}</td>
                            <td className="p-4">
                              {isExpired ? (
                                <span className="text-red-600 font-semibold">Kadaluarsa</span>
                              ) : (
                                <span className="text-green-600 font-semibold">{remaining}</span>
                              )}
                            </td>
                            <td className="p-4">{getStatusBadge(rental.status)}</td>
                          </tr>
                        )
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: KELOLA PRODUK */}
        {activeTab === 'kelolaProduk' && (
          <div>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-[#800000]">📦 Kelola Produk</h2>
              <button
                onClick={openCreateModal}
                className="bg-[#800000] text-white px-5 py-2 rounded-xl font-semibold hover:bg-[#600000] transition-all shadow-md"
              >
                + Tambah Produk
              </button>
            </div>

            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-x-auto">
              {products.length === 0 ? (
                <div className="p-6 text-center text-gray-400">Belum ada produk. Klik tombol "Tambah Produk"</div>
              ) : (
                <table className="w-full">
                  <thead className="bg-[#800000]/5 border-b border-gray-200">
                    <tr>
                      <th className="p-4 text-left font-semibold text-gray-700">Thumbnail</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Nama</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Kategori</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Harga/Minggu</th>
                      <th className="p-4 text-left font-semibold text-gray-700">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product) => (
                      <tr key={product.id} className="border-b border-gray-100 hover:bg-[#fff2f2] transition-colors">
                        <td className="p-4">
                          <img src={product.thumbnail} alt={product.name} className="h-12 w-12 object-cover rounded-xl shadow-md" />
                        </td>
                        <td className="p-4 font-medium text-gray-800">{product.name}</td>
                        <td className="p-4">
                          {product.category === 'game' ? '🎮 Game' : '📱 Android'}
                        </td>
                        <td className="p-4 font-semibold text-[#800000]">{formatRupiah(product.pricePerWeek)}</td>
                        <td className="p-4">
                          <button
                            onClick={() => openEditModal(product)}
                            className="bg-yellow-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium mr-2 hover:bg-yellow-600 transition-all"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => deleteProduct(product.id)}
                            className="bg-red-500 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-red-600 transition-all"
                          >
                            Hapus
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: KELOLA PESANAN */}
        {activeTab === 'kelolaPesanan' && (
          <div>
            <h2 className="text-2xl font-bold text-[#800000] mb-6">📜 Kelola Pesanan</h2>

            {/* Menunggu Konfirmasi */}
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] mb-6 overflow-hidden">
              <h3 className="text-xl font-bold p-5 border-b border-[#800000]/15 text-[#800000]">⏳ Menunggu Konfirmasi</h3>
              <div className="overflow-x-auto">
                {pendingRentals.length === 0 ? (
                  <div className="p-6 text-center text-gray-400">Belum ada pesanan pending</div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-[#800000]/5">
                      <tr>
                        <th className="p-4 text-left font-semibold text-gray-700">User</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Produk</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Durasi</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Total</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Pembayaran</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      {pendingRentals.map((rental) => (
                        <tr key={rental.id} className="border-b border-gray-100 hover:bg-[#fff2f2] transition-colors">
                          <td className="p-4 font-medium text-gray-800">{rental.user?.username || '-'}</td>
                          <td className="p-4 text-gray-600">{rental.product?.name || '-'}</td>
                          <td className="p-4 text-gray-600">{rental.quantity} x {getDurationLabel(rental.durationType)}</td>
                          <td className="p-4 font-semibold text-[#800000]">{formatRupiah(rental.totalPrice)}</td>
                          <td className="p-4">
                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">{getPaymentLabel(rental.paymentMethod)}</span>
                          </td>
                          <td className="p-4">
                            <button
                              onClick={() => confirmRental(rental.id)}
                              className="bg-green-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700 transition-all"
                            >
                              ✓ Konfirmasi
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>

            {/* Riwayat Semua Peminjaman */}
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-hidden">
              <h3 className="text-xl font-bold p-5 border-b border-[#800000]/15 text-[#800000]">📋 Riwayat Semua Peminjaman</h3>
              <div className="overflow-x-auto">
                {allRentals.length === 0 ? (
                  <div className="p-6 text-center text-gray-400">Belum ada riwayat peminjaman</div>
                ) : (
                  <table className="w-full">
                    <thead className="bg-[#800000]/5">
                      <tr>
                        <th className="p-4 text-left font-semibold text-gray-700">Tanggal Pesan</th>
                        <th className="p-4 text-left font-semibold text-gray-700">User</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Produk</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Durasi</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Mulai</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Berakhir</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Total</th>
                        <th className="p-4 text-left font-semibold text-gray-700">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {allRentals.map((rental) => (
                        <tr key={rental.id} className="border-b border-gray-100 hover:bg-[#fff2f2] transition-colors">
                          <td className="p-4 text-sm text-gray-500">{formatDateTime(rental.createdAt)}</td>
                          <td className="p-4 font-medium text-gray-800">{rental.user?.username || '-'}</td>
                          <td className="p-4 text-gray-600">{rental.product?.name || '-'}</td>
                          <td className="p-4 text-gray-600">{rental.quantity} x {getDurationLabel(rental.durationType)}</td>
                          <td className="p-4 text-sm text-gray-500">{formatDateTime(rental.startDate)}</td>
                          <td className="p-4 text-sm text-gray-500">{formatDateTime(rental.endDate)}</td>
                          <td className="p-4 font-semibold text-[#800000]">{formatRupiah(rental.totalPrice)}</td>
                          <td className="p-4">{getStatusBadge(rental.status)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* FOOTER */}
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

      {/* ========== MODAL FORM PRODUK ========== */}
      {showProductModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-[0_30px_50px_-15px_rgba(0,0,0,0.5)] animate-fadeIn">
            {/* Header Modal */}
            <div className="sticky top-0 bg-white z-10 flex justify-between items-center p-5 border-b border-[#800000]/15 rounded-t-2xl">
              <div className="flex items-center gap-2">
                <span className="text-2xl">{editingProduct ? '✏️' : '➕'}</span>
                <h2 className="text-xl font-bold text-[#800000]">
                  {editingProduct ? 'Edit Produk' : 'Tambah Produk Baru'}
                </h2>
              </div>
              <button 
                onClick={closeModal} 
                className="text-gray-400 hover:text-gray-600 hover:bg-gray-100 p-2 rounded-full transition-all duration-200"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={editingProduct ? updateProduct : createProduct} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {/* Nama Produk */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Nama Produk <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="name"
                    defaultValue={editingProduct?.name || ''}
                    placeholder="Contoh: Game Platformer"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium placeholder-[#800000]/50"
                    required
                  />
                </div>

                {/* Kategori */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Kategori <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="category"
                    defaultValue={editingProduct?.category || 'game'}
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium cursor-pointer"
                    required
                  >
                    <option value="game">🎮 Game</option>
                    <option value="aplikasi_android">📱 Aplikasi Android</option>
                  </select>
                </div>

                {/* Harga per Jam */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Harga per Jam <span className="text-gray-400 text-xs">(opsional)</span>
                  </label>
                  <input
                    type="number"
                    name="pricePerHour"
                    defaultValue={editingProduct?.pricePerHour || 0}
                    placeholder="0"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium placeholder-[#800000]/50"
                  />
                </div>

                {/* Harga per Hari */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Harga per Hari <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="pricePerDay"
                    defaultValue={editingProduct?.pricePerDay || ''}
                    placeholder="5000"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium placeholder-[#800000]/50"
                    required
                  />
                </div>

                {/* Harga per Minggu */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Harga per Minggu <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="pricePerWeek"
                    defaultValue={editingProduct?.pricePerWeek || ''}
                    placeholder="20000"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium placeholder-[#800000]/50"
                    required
                  />
                </div>

                {/* Harga per Bulan */}
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Harga per Bulan <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    name="pricePerMonth"
                    defaultValue={editingProduct?.pricePerMonth || ''}
                    placeholder="75000"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium placeholder-[#800000]/50"
                    required
                  />
                </div>

                {/* Link Akses */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Link Akses <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    name="accessLink"
                    defaultValue={editingProduct?.accessLink || ''}
                    placeholder="https://example.com/akses-produk"
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium placeholder-[#800000]/50"
                    required
                  />
                  <p className="text-xs text-gray-400 mt-1.5">🔗 Masukkan link apapun (itch.io, github, google drive, dll)</p>
                </div>

                {/* Thumbnail */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Thumbnail <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-4">
                    <input
                      type="file"
                      name="thumbnail"
                      accept="image/*"
                      className="flex-1 p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-semibold file:bg-[#800000]/10 file:text-[#800000] hover:file:bg-[#800000]/20"
                      required={!editingProduct}
                    />
                  </div>
                  {editingProduct?.thumbnail && (
                    <div className="mt-3 flex items-center gap-3 p-3 bg-[#fff2f2] rounded-xl">
                      <img src={editingProduct.thumbnail} alt="Current" className="h-12 w-12 object-cover rounded-lg shadow-md" />
                      <span className="text-xs text-gray-500">Thumbnail saat ini</span>
                    </div>
                  )}
                  <p className="text-xs text-gray-400 mt-1.5">📸 Format: JPG, PNG, GIF. Maksimal 5MB</p>
                </div>

                {/* Deskripsi */}
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">
                    Deskripsi <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    name="description"
                    rows={4}
                    defaultValue={editingProduct?.description || ''}
                    placeholder="Jelaskan detail produk, fitur, dan keunggulannya..."
                    className="w-full p-3 border-2 border-gray-200 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 transition-all bg-white text-gray-900 font-medium placeholder-[#800000]/50 resize-none"
                    required
                  ></textarea>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 mt-8 pt-4 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-[#800000] text-white py-3 rounded-xl font-semibold hover:bg-[#600000] disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      Memproses...
                    </>
                  ) : (
                    <>
                      {editingProduct ? '💾 Update Produk' : '💾 Simpan Produk'}
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-6 py-3 rounded-xl font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-all"
                >
                  Batal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: scale(0.95);
          }
          to {
            opacity: 1;
            transform: scale(1);
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
      `}</style>
    </div>
  )
}