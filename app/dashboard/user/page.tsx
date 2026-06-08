'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import ProductDetailModal from '@/components/ProductDetailModal'

type TabType = 'dashboard' | 'products' | 'transactions'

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

interface Rental {
  id: string
  product: Product
  quantity: number
  durationType: string
  totalPrice: number
  status: string
  startDate: string | null
  endDate: string | null
  createdAt: string
}

export default function UserDashboard() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<TabType>('dashboard')
  const [user, setUser] = useState<any>(null)
  const [products, setProducts] = useState<Product[]>([])
  const [cartCount, setCartCount] = useState(0)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [showLinkModal, setShowLinkModal] = useState(false)
  const [selectedLink, setSelectedLink] = useState({ url: '', productName: '' })
  
  // SEARCH & FILTER STATE
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [sortPrice, setSortPrice] = useState('') // 'asc', 'desc', or ''
  
  const [stats, setStats] = useState({
    totalTransactions: 0,
    totalSpend: 0,
    totalActive: 0,
    totalExpired: 0
  })
  
  const [activeRentals, setActiveRentals] = useState<Rental[]>([])
  const [pendingRentals, setPendingRentals] = useState<Rental[]>([])
  const [allRentals, setAllRentals] = useState<Rental[]>([])

  useEffect(() => {
    checkAuth()
    
    const interval = setInterval(() => {
      if (!isLoading) {
        fetchRentals()
      }
    }, 10000)
    
    return () => clearInterval(interval)
  }, [])

  // Fetch products whenever search, category, or sort changes
  useEffect(() => {
    if (activeTab === 'products' && user) {
      fetchProducts()
    }
  }, [searchQuery, categoryFilter, sortPrice, activeTab, user])

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/user/me')
      if (!res.ok) {
        router.replace('/login')
        return
      }
      const data = await res.json()
      if (data.role !== 'USER') {
        router.replace('/dashboard/admin')
        return
      }
      setUser(data)
      setIsLoading(false)
      fetchCartCount()
      fetchRentals()
    } catch (error) {
      router.replace('/login')
    }
  }

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams()
      if (searchQuery) params.append('search', searchQuery)
      if (categoryFilter) params.append('category', categoryFilter)
      if (sortPrice) params.append('sortPrice', sortPrice)
      
      const res = await fetch(`/api/products?${params.toString()}`)
      const data = await res.json()
      setProducts(data)
    } catch (error) {
      console.error('Failed to fetch products', error)
    }
  }

  const fetchCartCount = async () => {
    const res = await fetch('/api/cart/count')
    const data = await res.json()
    setCartCount(data.count)
  }

  const fetchRentals = async () => {
    const res = await fetch('/api/rentals/user')
    const data = await res.json()
    setAllRentals(data)
    
    const active = data.filter((r: Rental) => r.status === 'AKTIF')
    const expired = data.filter((r: Rental) => r.status === 'KADALUARSA')
    const pending = data.filter((r: Rental) => r.status === 'MENUNGGU_KONFIRMASI')
    
    setStats({
      totalTransactions: data.length,
      totalSpend: data.reduce((sum: number, r: Rental) => sum + r.totalPrice, 0),
      totalActive: active.length,
      totalExpired: expired.length
    })
    
    setActiveRentals(active)
    setPendingRentals(pending)
  }

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/login')
  }

  const handleAddToCart = async (productId: string, durationType: string = 'per_week', quantity: number = 1) => {
    await fetch('/api/cart', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, durationType, quantity })
    })
    fetchCartCount()
    alert('Ditambahkan ke keranjang!')
  }

  const openLinkModal = (url: string, productName: string) => {
    setSelectedLink({ url, productName })
    setShowLinkModal(true)
  }

  const formatLink = (url: string) => {
    if (!url) return '#'
    if (url.startsWith('http://') || url.startsWith('https://')) {
      return url
    }
    return `https://${url}`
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

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff2f2]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#800000]"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#fff2f2] flex flex-col">
      {/* ========== NAVBAR PREMIUM ========== */}
      <nav className="bg-[#800000] px-6 py-3 flex justify-between items-center sticky top-0 z-20 shadow-[0_8px_20px_-6px_rgba(0,0,0,0.3)]">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎮</span>
          <h1 className="text-xl font-bold text-white tracking-wide">Raiental</h1>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-white rounded-full px-4 py-1.5 shadow-md border border-[#800000]/20">
            <span className="text-sm font-medium text-gray-700">
              👋 Halo, <span className="text-[#800000] font-semibold">{user?.username || 'User'}</span>
            </span>
          </div>

          <button 
            onClick={() => router.push('/dashboard/user/profile')} 
            className="bg-white hover:bg-gray-100 p-2 rounded-full transition-all duration-200 hover:scale-110 shadow-md"
          >
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-[#800000] text-base">👤</div>
          </button>

          <button 
            onClick={() => router.push('/dashboard/user/cart')} 
            className="relative bg-white hover:bg-gray-100 p-2 rounded-full transition-all duration-200 hover:scale-110 shadow-md"
          >
            <div className="w-6 h-6 rounded-full flex items-center justify-center text-[#800000] text-base">🛒</div>
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-yellow-400 text-[#800000] text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold shadow-md">
                {cartCount}
              </span>
            )}
          </button>

          <button 
            onClick={handleLogout} 
            className="bg-white hover:bg-gray-100 px-4 py-2 rounded-full font-semibold text-[#800000] transition-all duration-200 hover:scale-105 text-sm shadow-md flex items-center gap-1"
          >
            🚪 Logout
          </button>
        </div>
      </nav>

      {/* Tabs */}
      <div className="flex border-b border-[#800000]/20 bg-white/40 backdrop-blur-sm px-6 mt-4 mx-6 rounded-t-xl">
        {(['dashboard', 'products', 'transactions'] as TabType[]).map((tab) => (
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
            {tab === 'products' && '📦 Produk'}
            {tab === 'transactions' && '📜 Riwayat'}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="flex-1 p-6 max-w-7xl mx-auto w-full">
        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-500 font-medium text-sm">Total Transaksi</p>
                  <span className="text-2xl">📊</span>
                </div>
                <p className="text-3xl font-bold text-[#800000]">{stats.totalTransactions}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-500 font-medium text-sm">Total Spend</p>
                  <span className="text-2xl">💰</span>
                </div>
                <p className="text-3xl font-bold text-[#800000]">{formatRupiah(stats.totalSpend)}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-500 font-medium text-sm">Aktif</p>
                  <span className="text-2xl">✅</span>
                </div>
                <p className="text-3xl font-bold text-green-600">{stats.totalActive}</p>
              </div>
              <div className="bg-white p-5 rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.4)] hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.5)] transition-all duration-300 hover:-translate-y-1">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-gray-500 font-medium text-sm">Kadaluarsa</p>
                  <span className="text-2xl">⏰</span>
                </div>
                <p className="text-3xl font-bold text-red-600">{stats.totalExpired}</p>
              </div>
            </div>

            {/* Active Rentals */}
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] mb-8 overflow-hidden">
              <div className="p-5 border-b border-[#800000]/15 bg-gradient-to-r from-[#800000]/5 to-transparent">
                <h3 className="text-xl font-bold text-[#800000]">🎯 Aplikasi yang Masih Aktif</h3>
              </div>
              {activeRentals.length === 0 ? (
                <p className="p-6 text-gray-400 text-center">Belum ada aplikasi aktif</p>
              ) : (
                activeRentals.map((rental) => {
                  const now = new Date()
                  const endDate = rental.endDate ? new Date(rental.endDate) : null
                  const isStillActive = rental.status === 'AKTIF' && endDate && endDate > now
                  
                  return (
                    <div key={rental.id} className="p-5 border-b border-gray-100 hover:bg-[#fff2f2] transition-colors flex justify-between items-center">
                      <div>
                        <p className="font-semibold text-gray-800">{rental.product.name}</p>
                        <p className="text-sm text-gray-400 mt-1">
                          ⏱ Berlaku sampai: {formatDateTime(rental.endDate)}
                        </p>
                      </div>
                      {isStillActive && rental.product.accessLink && (
                        <button
                          onClick={() => openLinkModal(rental.product.accessLink, rental.product.name)}
                          className="bg-[#800000] hover:bg-[#600000] text-white px-5 py-2 rounded-xl text-sm font-medium transition-all shadow-md hover:shadow-lg"
                        >
                          🔗 Akses Link
                        </button>
                      )}
                    </div>
                  )
                })
              )}
            </div>

            {/* Pending Rentals - UDAH ADA TANGGAL PEMESANAN */}
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-hidden">
              <div className="p-5 border-b border-[#800000]/15 bg-gradient-to-r from-[#800000]/5 to-transparent">
                <h3 className="text-xl font-bold text-[#800000]">⏳ Menunggu Persetujuan Admin</h3>
              </div>
              {pendingRentals.length === 0 ? (
                <p className="p-6 text-gray-400 text-center">Tidak ada pesanan pending</p>
              ) : (
                pendingRentals.map((rental) => (
                  <div key={rental.id} className="p-5 border-b border-gray-100 hover:bg-[#fff2f2] transition-colors">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-gray-800">{rental.product.name}</p>
                        <p className="text-sm text-yellow-600 mt-1 flex items-center gap-1">
                          <span className="animate-pulse">⏳</span> Status: Menunggu Konfirmasi
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-gray-400">Tanggal Pemesanan</p>
                        <p className="text-sm font-medium text-gray-600">{formatDateTime(rental.createdAt)}</p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PRODUCTS - SEARCH, FILTER KATEGORI, SORT HARGA UDAH JALAN */}
        {activeTab === 'products' && (
          <div>
            <div className="mb-6 flex flex-wrap gap-3">
              <input
                type="text"
                placeholder="🔍 Cari produk..."
                className="flex-1 p-3 border-2 border-[#800000]/30 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 shadow-sm bg-white font-medium text-gray-800 placeholder:text-gray-400 transition-all"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <select 
                className="p-3 border-2 border-[#800000]/30 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 shadow-sm bg-white font-medium text-gray-800 cursor-pointer transition-all" 
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
              >
                <option value="">📋 Semua Kategori</option>
                <option value="game">🎮 Game</option>
                <option value="aplikasi_android">📱 Aplikasi Android</option>
              </select>
              <select 
                className="p-3 border-2 border-[#800000]/30 rounded-xl focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 shadow-sm bg-white font-medium text-gray-800 cursor-pointer transition-all"
                value={sortPrice}
                onChange={(e) => setSortPrice(e.target.value)}
              >
                <option value="">💰 Urutkan Harga</option>
                <option value="asc">Harga Terendah</option>
                <option value="desc">Harga Tertinggi</option>
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {products.length === 0 ? (
                <div className="col-span-full text-center py-12 text-gray-400">Produk tidak ditemukan</div>
              ) : (
                products.map((product) => (
                  <div 
                    key={product.id} 
                    className="bg-white rounded-2xl shadow-[0_15px_30px_-12px_rgba(0,0,0,0.3)] overflow-hidden transition-all duration-300 hover:shadow-[0_25px_40px_-12px_rgba(0,0,0,0.4)] hover:-translate-y-2 group cursor-pointer"
                  >
                    <div className="relative overflow-hidden">
                      <img
                        src={product.thumbnail}
                        alt={product.name}
                        className="w-full h-44 object-cover group-hover:scale-110 transition-transform duration-500"
                      />
                      <div className="absolute top-2 right-2 bg-[#800000]/90 backdrop-blur-sm text-white px-2 py-1 rounded-lg text-xs font-medium">
                        {product.category === 'game' ? '🎮 Game' : '📱 Android'}
                      </div>
                    </div>
                    <div className="p-4">
                      <h3 className="font-bold text-lg text-gray-800 line-clamp-1">{product.name}</h3>
                      <p className="text-[#800000] font-bold text-xl mt-2">
                        {formatRupiah(product.pricePerWeek)} 
                        <span className="text-xs font-normal text-gray-400"> / minggu</span>
                      </p>
                      <div className="flex gap-2 mt-4">
                        <button
                          onClick={() => setSelectedProduct(product)}
                          className="flex-1 bg-gray-100 hover:bg-gray-200 text-gray-700 py-2 rounded-xl text-sm font-medium transition-all"
                        >
                          Detail
                        </button>
                        <button
                          onClick={() => handleAddToCart(product.id)}
                          className="flex-1 bg-[#800000] hover:bg-[#600000] text-white py-2 rounded-xl text-sm font-medium transition-all shadow-md hover:shadow-lg flex items-center justify-center gap-1"
                        >
                          🛒 Keranjang
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: TRANSACTIONS */}
        {activeTab === 'transactions' && (
          <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-x-auto">
            <table className="w-full">
              <thead className="bg-[#800000] text-white">
                <tr>
                  <th className="p-4 text-left rounded-tl-2xl">Produk</th>
                  <th className="p-4 text-left">Durasi</th>
                  <th className="p-4 text-left">Mulai</th>
                  <th className="p-4 text-left">Berakhir</th>
                  <th className="p-4 text-left">Total</th>
                  <th className="p-4 text-left">Status</th>
                  <th className="p-4 text-left rounded-tr-2xl">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {allRentals.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-6 text-center text-gray-400">Belum ada transaksi</td>
                  </tr>
                ) : (
                  allRentals.map((rental) => {
                    const now = new Date()
                    const endDate = rental.endDate ? new Date(rental.endDate) : null
                    const isExpired = rental.status === 'AKTIF' && endDate && endDate <= now
                    
                    return (
                      <tr key={rental.id} className="border-b border-gray-100 hover:bg-[#fff2f2] transition-colors">
                        <td className="p-4 font-medium text-gray-800">{rental.product.name}</td>
                        <td className="p-4 text-gray-600">
                          {rental.quantity} x {rental.durationType.replace('_', ' ')}
                        </td>
                        <td className="p-4 text-sm text-gray-500">{formatDateTime(rental.startDate)}</td>
                        <td className="p-4 text-sm text-gray-500">{formatDateTime(rental.endDate)}</td>
                        <td className="p-4 font-semibold text-[#800000]">{formatRupiah(rental.totalPrice)}</td>
                        <td className="p-4">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                            isExpired ? 'bg-red-50 text-red-600' :
                            rental.status === 'AKTIF' ? 'bg-green-50 text-green-700' :
                            rental.status === 'MENUNGGU_KONFIRMASI' ? 'bg-yellow-50 text-yellow-700' :
                            'bg-red-50 text-red-600'
                          }`}>
                            {isExpired ? 'Kadaluarsa' :
                             rental.status === 'MENUNGGU_KONFIRMASI' ? 'Menunggu' :
                             rental.status === 'AKTIF' ? 'Aktif' : 'Kadaluarsa'}
                          </span>
                        </td>
                        <td className="p-4">
                          {rental.status === 'AKTIF' && !isExpired && rental.product.accessLink && (
                            <button
                              onClick={() => openLinkModal(rental.product.accessLink, rental.product.name)}
                              className="text-[#800000] hover:text-[#600000] font-medium transition-all hover:underline"
                            >
                              Akses Link →
                            </button>
                          )}
                          {isExpired && <span className="text-gray-400 text-sm">Link tidak tersedia</span>}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ========== FOOTER ========== */}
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

      {/* Product Detail Modal */}
      {selectedProduct && (
        <ProductDetailModal
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onAddToCart={(id: string) => handleAddToCart(id)}
        />
      )}

      {/* POPUP LINK MODAL */}
      {showLinkModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl max-w-md w-full mx-4 overflow-hidden shadow-[0_30px_50px_-15px_rgba(0,0,0,0.5)]">
            <div className="bg-[#800000] px-6 py-4">
              <h3 className="text-white text-xl font-semibold">🔗 Akses {selectedLink.productName}</h3>
            </div>
            
            <div className="p-6">
              <div className="bg-[#fff2f2] p-4 rounded-xl mb-5 break-all border border-[#800000]/10">
                <p className="text-sm text-[#800000] font-medium mb-1">Link Akses Anda:</p>
                <a
                  href={formatLink(selectedLink.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#800000] font-mono text-sm hover:underline break-all"
                >
                  {selectedLink.url}
                </a>
              </div>
              
              <div className="flex flex-col gap-3">
                <a
                  href={formatLink(selectedLink.url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full bg-[#800000] hover:bg-[#600000] text-white py-3 rounded-xl font-semibold transition-all text-center shadow-md hover:shadow-lg"
                >
                  🚀 Buka Link Sekarang
                </a>
                
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(selectedLink.url)
                    alert('✅ Link berhasil disalin!')
                  }}
                  className="w-full bg-gray-100 hover:bg-gray-200 text-gray-700 py-3 rounded-xl font-medium transition-all"
                >
                  📋 Salin Link
                </button>
                
                <button
                  onClick={() => setShowLinkModal(false)}
                  className="w-full border border-gray-200 hover:bg-gray-50 text-gray-600 py-3 rounded-xl font-medium transition-all"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}