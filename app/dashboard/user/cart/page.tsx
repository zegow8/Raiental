'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

interface CartItem {
  id: string
  quantity: number
  durationType: string
  isChecked: boolean
  product: {
    id: string
    name: string
    category: string
    pricePerHour: number
    pricePerDay: number
    pricePerWeek: number
    pricePerMonth: number
    thumbnail: string
    accessLink: string
    description: string
  }
}

export default function CartPage() {
  const router = useRouter()
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetchCart()
  }, [])

  const fetchCart = async () => {
    try {
      const res = await fetch('/api/cart')
      const data = await res.json()
      setCartItems(data)
    } catch (error) {
      console.error('Error fetching cart:', error)
    } finally {
      setLoading(false)
    }
  }

  const getPriceByDuration = (item: CartItem): number => {
    const product = item.product
    if (!product) return 0
    switch (item.durationType) {
      case 'per_hour': return product.pricePerHour
      case 'per_day': return product.pricePerDay
      case 'per_week': return product.pricePerWeek
      case 'per_month': return product.pricePerMonth
      default: return product.pricePerWeek
    }
  }

  const getTotalPrice = (item: CartItem): number => {
    return getPriceByDuration(item) * item.quantity
  }

  const getGrandTotal = (): number => {
    return cartItems
      .filter(item => item.isChecked && item.product)
      .reduce((sum, item) => sum + getTotalPrice(item), 0)
  }

  const updateQuantity = async (cartId: string, newQuantity: number) => {
    if (newQuantity < 1) return
    
    const res = await fetch('/api/cart/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cartId, quantity: newQuantity })
    })
    
    if (res.ok) {
      fetchCart()
    }
  }

  const updateDuration = async (cartId: string, newDuration: string) => {
    const res = await fetch('/api/cart/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cartId, durationType: newDuration })
    })
    
    if (res.ok) {
      fetchCart()
    }
  }

  const toggleCheck = async (cartId: string, currentChecked: boolean) => {
    const res = await fetch('/api/cart/update', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ cartId, isChecked: !currentChecked })
    })
    
    if (res.ok) {
      fetchCart()
    }
  }

  const removeItem = async (cartId: string) => {
    if (!confirm('Hapus item ini dari keranjang?')) return
    
    const res = await fetch(`/api/cart?id=${cartId}`, {
      method: 'DELETE'
    })
    
    if (res.ok) {
      fetchCart()
    }
  }

  const handleCheckout = () => {
    const checkedItems = cartItems.filter(item => item.isChecked && item.product)
    
    if (checkedItems.length === 0) {
      alert('Pilih minimal 1 produk untuk checkout')
      return
    }
    
    router.push('/dashboard/user/checkout')
  }

  const formatRupiah = (number: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(number)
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

  if (loading) {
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
            onClick={() => router.push('/dashboard/user')}
            className="text-white/80 hover:text-white transition-colors flex items-center gap-2 text-lg"
          >
            ← Kembali
          </button>
          <h1 className="text-xl font-bold text-white">Raiental - Keranjang</h1>
        </div>
        <button
          onClick={() => router.push('/dashboard/user')}
          className="bg-white/20 hover:bg-white/30 text-white px-5 py-2 rounded-xl font-medium transition-all backdrop-blur-sm"
        >
          Lanjut Belanja
        </button>
      </nav>

      <div className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-hidden">
              <div className="p-5 border-b border-[#800000]/10">
                <h2 className="text-xl font-bold text-[#800000]">🛒 Keranjang Belanja</h2>
                <p className="text-sm text-gray-400 mt-1">{cartItems.length} item</p>
              </div>
              
              {cartItems.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="text-7xl mb-4">🛒</div>
                  <p className="text-gray-400 text-lg">Keranjang kosong</p>
                  <div className="mt-6">
                    <button
                      onClick={() => router.push('/dashboard/user')}
                      className="bg-[#800000] text-white px-6 py-2 rounded-xl font-medium hover:bg-[#600000] transition-all shadow-md"
                    >
                      Lihat Produk
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {cartItems.map((item) => {
                    const isProductAvailable = item.product && item.product.id
                    
                    return (
                      <div key={item.id} className="p-5 flex flex-col md:flex-row gap-4 hover:bg-[#fff2f2] transition-colors">
                        {/* Checkbox */}
                        <div className="flex items-start">
                          <input
                            type="checkbox"
                            checked={item.isChecked}
                            onChange={() => toggleCheck(item.id, item.isChecked)}
                            className="w-5 h-5 mt-2 cursor-pointer accent-[#800000]"
                            disabled={!isProductAvailable}
                          />
                        </div>
                        
                        {/* Thumbnail */}
                        <div className="w-24 h-24 shrink-0 rounded-xl overflow-hidden shadow-md">
                          {isProductAvailable ? (
                            <img
                              src={item.product.thumbnail}
                              alt={item.product.name}
                              className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                            />
                          ) : (
                            <div className="w-full h-full bg-gray-100 rounded-xl flex items-center justify-center text-gray-400">
                              ?
                            </div>
                          )}
                        </div>
                        
                        {/* Info */}
                        <div className="flex-1">
                          {!isProductAvailable ? (
                            <div>
                              <p className="text-red-500 font-semibold">⚠️ Produk tak tersedia lagi</p>
                              <p className="text-sm text-gray-400 mt-1">Produk ini telah dihapus oleh admin</p>
                            </div>
                          ) : (
                            <>
                              <h3 className="font-bold text-lg text-gray-800">{item.product.name}</h3>
                              <p className="text-gray-400 text-sm mt-1">
                                {item.product.category === 'game' ? '🎮 Game' : '📱 Aplikasi Android'}
                              </p>
                              
                              {/* Duration Select & Quantity - DIPERJELAS */}
                              <div className="mt-3 flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-gray-700">Durasi:</span>
                                  <select
                                    value={item.durationType}
                                    onChange={(e) => updateDuration(item.id, e.target.value)}
                                    className="p-2.5 border-2 border-[#800000]/30 rounded-xl text-sm bg-white focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 font-medium text-gray-800 shadow-sm"
                                    disabled={!item.isChecked}
                                  >
                                    {item.product.pricePerHour > 0 && (
                                      <option value="per_hour" className="py-1">⏱️ Per Jam - {formatRupiah(item.product.pricePerHour)}</option>
                                    )}
                                    <option value="per_day" className="py-1">📅 Per Hari - {formatRupiah(item.product.pricePerDay)}</option>
                                    <option value="per_week" className="py-1">📆 Per Minggu - {formatRupiah(item.product.pricePerWeek)}</option>
                                    {item.product.pricePerMonth > 0 && (
                                      <option value="per_month" className="py-1">🗓️ Per Bulan - {formatRupiah(item.product.pricePerMonth)}</option>
                                    )}
                                  </select>
                                </div>
                                
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-gray-700">Quantity:</span>
                                  <div className="flex items-center border-2 border-gray-300 rounded-xl overflow-hidden bg-white">
                                    <button
                                      onClick={() => updateQuantity(item.id, item.quantity - 1)}
                                      className="w-8 h-8 bg-gray-100 hover:bg-gray-200 text-lg font-bold transition-colors disabled:opacity-50"
                                      disabled={!item.isChecked}
                                    >
                                      -
                                    </button>
                                    <span className="w-12 text-center font-semibold text-gray-800">{item.quantity}</span>
                                    <button
                                      onClick={() => updateQuantity(item.id, item.quantity + 1)}
                                      className="w-8 h-8 bg-gray-100 hover:bg-gray-200 text-lg font-bold transition-colors disabled:opacity-50"
                                      disabled={!item.isChecked}
                                    >
                                      +
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                        
                        {/* Price & Remove */}
                        <div className="text-right min-w-32">
                          {isProductAvailable && (
                            <>
                              <p className="font-bold text-xl text-[#800000]">{formatRupiah(getTotalPrice(item))}</p>
                              <p className="text-xs text-gray-400 mt-1">
                                {getDurationLabel(item.durationType)} × {item.quantity}
                              </p>
                            </>
                          )}
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-red-400 text-sm mt-2 hover:text-red-600 transition-colors flex items-center gap-1 ml-auto"
                          >
                            🗑️ Hapus
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>
          
          {/* Summary - sticky dengan soft shadow */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] sticky top-24 overflow-hidden">
              <div className="p-5 border-b border-[#800000]/10 bg-gradient-to-r from-[#800000]/5 to-transparent">
                <h2 className="text-xl font-bold text-[#800000]">📋 Ringkasan Belanja</h2>
              </div>
              
              <div className="p-5 space-y-4">
                <div className="flex justify-between text-gray-600">
                  <span>Total Harga ({cartItems.filter(i => i.isChecked && i.product).length} item)</span>
                  <span className="font-semibold text-gray-800">{formatRupiah(getGrandTotal())}</span>
                </div>
                
                <div className="border-t border-gray-100 pt-4 mt-2">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-800">Total Tagihan</span>
                    <span className="font-bold text-2xl text-[#800000]">{formatRupiah(getGrandTotal())}</span>
                  </div>
                </div>
                
                <div className="bg-[#fff2f2] p-4 rounded-xl mt-4 border border-[#800000]/10">
                  <p className="font-semibold text-[#800000] text-sm">ℹ️ Informasi:</p>
                  <p className="text-xs text-gray-600 mt-1">Setelah checkout, Anda akan diarahkan ke halaman pembayaran. Pesanan akan diproses setelah admin mengonfirmasi pembayaran.</p>
                </div>
                
                <button
                  onClick={handleCheckout}
                  disabled={cartItems.filter(i => i.isChecked && i.product).length === 0}
                  className="w-full bg-[#800000] text-white py-3 rounded-xl font-bold hover:bg-[#600000] disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg mt-4"
                >
                  {cartItems.filter(i => i.isChecked && i.product).length === 0 
                    ? 'Pilih Produk Terlebih Dahulu' 
                    : `🚀 Lanjut ke Checkout (${cartItems.filter(i => i.isChecked && i.product).length} item)`}
                </button>
              </div>
            </div>
          </div>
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