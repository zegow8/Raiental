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

interface CheckoutItem {
  cartId: string
  productId: string
  productName: string
  productThumbnail: string
  quantity: number
  durationType: string
  pricePerUnit: number
  totalPrice: number
}

type PaymentMethod = 'shopeepay' | 'bank' | 'qris' | 'gopay' | 'ovo' | 'dana'

export default function CheckoutPage() {
  const router = useRouter()
  const [checkoutItems, setCheckoutItems] = useState<CheckoutItem[]>([])
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [selectedPayment, setSelectedPayment] = useState<PaymentMethod>('bank')

  useEffect(() => {
    loadCheckedItems()
  }, [])

  const loadCheckedItems = async () => {
    try {
      const res = await fetch('/api/cart')
      const cartItems: CartItem[] = await res.json()
      
      const checked = cartItems.filter(item => item.isChecked && item.product)
      
      const items: CheckoutItem[] = checked.map(item => {
        let pricePerUnit = 0
        switch (item.durationType) {
          case 'per_hour': pricePerUnit = item.product.pricePerHour; break
          case 'per_day': pricePerUnit = item.product.pricePerDay; break
          case 'per_week': pricePerUnit = item.product.pricePerWeek; break
          case 'per_month': pricePerUnit = item.product.pricePerMonth; break
          default: pricePerUnit = item.product.pricePerWeek
        }
        
        return {
          cartId: item.id,
          productId: item.product.id,
          productName: item.product.name,
          productThumbnail: item.product.thumbnail,
          quantity: item.quantity,
          durationType: item.durationType,
          pricePerUnit: pricePerUnit,
          totalPrice: pricePerUnit * item.quantity
        }
      })
      
      setCheckoutItems(items)
    } catch (error) {
      console.error('Error loading checkout items:', error)
    } finally {
      setLoading(false)
    }
  }

  const updateItemDuration = (index: number, newDuration: string) => {
    const updated = [...checkoutItems]
    const item = updated[index]
    
    fetch(`/api/products/${item.productId}`)
      .then(res => res.json())
      .then(product => {
        let pricePerUnit = 0
        switch (newDuration) {
          case 'per_hour': pricePerUnit = product.pricePerHour; break
          case 'per_day': pricePerUnit = product.pricePerDay; break
          case 'per_week': pricePerUnit = product.pricePerWeek; break
          case 'per_month': pricePerUnit = product.pricePerMonth; break
          default: pricePerUnit = product.pricePerWeek
        }
        
        updated[index].durationType = newDuration
        updated[index].pricePerUnit = pricePerUnit
        updated[index].totalPrice = pricePerUnit * updated[index].quantity
        setCheckoutItems(updated)
      })
  }

  const updateItemQuantity = (index: number, newQuantity: number) => {
    if (newQuantity < 1) return
    const updated = [...checkoutItems]
    updated[index].quantity = newQuantity
    updated[index].totalPrice = updated[index].pricePerUnit * newQuantity
    setCheckoutItems(updated)
  }

  const getGrandTotal = (): number => {
    return checkoutItems.reduce((sum, item) => sum + item.totalPrice, 0)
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

  const handlePayment = async () => {
    if (checkoutItems.length === 0) {
      alert('Tidak ada produk yang dipilih')
      return
    }

    setProcessing(true)

    const items = checkoutItems.map(item => ({
      cartId: item.cartId,
      productId: item.productId,
      quantity: item.quantity,
      durationType: item.durationType
    }))

    const res = await fetch('/api/rentals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, paymentMethod: selectedPayment })
    })

    if (res.ok) {
      alert(`Pesanan berhasil dibuat! Silakan selesaikan pembayaran via ${getPaymentLabel(selectedPayment)}. Pesanan akan diproses setelah admin konfirmasi.`)
      router.push('/dashboard/user')
    } else {
      const error = await res.json()
      alert(error.error || 'Gagal checkout')
    }

    setProcessing(false)
  }

  const getPaymentLabel = (method: PaymentMethod): string => {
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

  const getPaymentIcon = (method: PaymentMethod): string => {
    switch (method) {
      case 'shopeepay': return '🛍️'
      case 'bank': return '🏦'
      case 'qris': return '📱'
      case 'gopay': return '💚'
      case 'ovo': return '💜'
      case 'dana': return '🔵'
      default: return '🏦'
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#fff2f2]">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#800000]"></div>
      </div>
    )
  }

  if (checkoutItems.length === 0) {
    return (
      <div className="min-h-screen bg-[#fff2f2] flex flex-col">
        <nav className="bg-[#800000] px-6 py-4 shadow-[0_12px_25px_-8px_rgba(0,0,0,0.5)]">
          <h1 className="text-xl font-bold text-white">Raiental - Checkout</h1>
        </nav>
        <div className="flex-1 container mx-auto px-4 py-8 text-center">
          <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] p-8 max-w-md mx-auto">
            <div className="text-6xl mb-4">🛒</div>
            <p className="text-gray-500 mb-4">Tidak ada produk yang dipilih untuk checkout</p>
            <button
              onClick={() => router.push('/dashboard/user')}
              className="bg-[#800000] text-white px-6 py-2 rounded-xl font-medium hover:bg-[#600000] transition-all shadow-md"
            >
              Kembali ke Belanja
            </button>
          </div>
        </div>
        <div className="max-w-7xl mx-auto w-full px-6 pt-6 pb-8">
          <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] p-6 text-center">
            <p className="text-gray-600 font-medium">Butuh bantuan? Hubungi developer</p>
            <div className="flex justify-center gap-6 mt-4">
              <a href="https://instagram.com/eddlyaa__" target="_blank" rel="noopener noreferrer" className="bg-[#800000]/10 hover:bg-[#800000]/20 p-3 rounded-full transition-all duration-300 hover:scale-110">
                <svg className="w-6 h-6 text-[#800000]" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069z"/><path d="M12 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162z"/></svg>
              </a>
              <a href="https://wa.me/6281547184307" target="_blank" rel="noopener noreferrer" className="bg-[#800000]/10 hover:bg-[#800000]/20 p-3 rounded-full transition-all duration-300 hover:scale-110">
                <svg className="w-6 h-6 text-[#800000]" fill="currentColor" viewBox="0 0 24 24"><path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.563 1.098 3.677l-1.267 3.881 3.967-1.177c1.049.567 2.222.862 3.417.861 3.181 0 5.767-2.586 5.768-5.766.002-3.18-2.585-5.766-5.767-5.766z"/></svg>
              </a>
            </div>
            <p className="text-gray-400 text-xs mt-5">© 2026 Raiental. All rights deserved.</p>
          </div>
        </div>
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
          <h1 className="text-xl font-bold text-white">Raiental - Checkout</h1>
        </div>
        <button
          onClick={() => router.push('/dashboard/user/cart')}
          className="bg-white/20 hover:bg-white/30 text-white px-5 py-2 rounded-xl font-medium transition-all backdrop-blur-sm"
        >
          Kembali ke Keranjang
        </button>
      </nav>

      <div className="flex-1 container mx-auto px-4 py-8 max-w-7xl">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Checkout Items */}
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] mb-6 overflow-hidden">
              <div className="p-5 border-b border-[#800000]/10">
                <h2 className="text-xl font-bold text-[#800000]">📋 Detail Pesanan</h2>
              </div>
              
              <div className="divide-y divide-gray-100">
                {checkoutItems.map((item, index) => (
                  <div key={item.cartId} className="p-5 flex flex-col md:flex-row gap-4 hover:bg-[#fff2f2] transition-colors">
                    {/* Thumbnail */}
                    <div className="w-24 h-24 shrink-0 rounded-xl overflow-hidden shadow-md">
                      <img
                        src={item.productThumbnail}
                        alt={item.productName}
                        className="w-full h-full object-cover hover:scale-110 transition-transform duration-300"
                      />
                    </div>
                    
                    {/* Info */}
                    <div className="flex-1">
                      <h3 className="font-bold text-lg text-gray-800">{item.productName}</h3>
                      
                      <div className="mt-3 flex flex-wrap gap-4">
                        {/* Duration Select - DIPERJELAS */}
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-700">Durasi:</span>
                          <select
                            value={item.durationType}
                            onChange={(e) => updateItemDuration(index, e.target.value)}
                            className="p-2.5 border-2 border-[#800000]/30 rounded-xl text-sm bg-white focus:border-[#800000] focus:outline-none focus:ring-2 focus:ring-[#800000]/20 font-medium text-gray-800 shadow-sm"
                          >
                            {item.pricePerUnit > 0 && (
                              <option value="per_hour" className="py-1">⏱️ Per Jam - {formatRupiah(item.pricePerUnit)}</option>
                            )}
                            <option value="per_day" className="py-1">📅 Per Hari - {formatRupiah(item.pricePerUnit)}</option>
                            <option value="per_week" className="py-1">📆 Per Minggu - {formatRupiah(item.pricePerUnit)}</option>
                            <option value="per_month" className="py-1">🗓️ Per Bulan - {formatRupiah(item.pricePerUnit)}</option>
                          </select>
                        </div>
                        
                        {/* Quantity */}
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-gray-700">Quantity:</span>
                          <div className="flex items-center border-2 border-gray-300 rounded-xl overflow-hidden bg-white">
                            <button
                              onClick={() => updateItemQuantity(index, item.quantity - 1)}
                              className="w-8 h-8 bg-gray-100 hover:bg-gray-200 text-lg font-bold transition-colors"
                            >
                              -
                            </button>
                            <span className="w-12 text-center font-semibold text-gray-800">{item.quantity}</span>
                            <button
                              onClick={() => updateItemQuantity(index, item.quantity + 1)}
                              className="w-8 h-8 bg-gray-100 hover:bg-gray-200 text-lg font-bold transition-colors"
                            >
                              +
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    {/* Price */}
                    <div className="text-right min-w-32">
                      <p className="font-bold text-xl text-[#800000]">{formatRupiah(item.totalPrice)}</p>
                      <p className="text-xs text-gray-400 mt-1">
                        {getDurationLabel(item.durationType)} × {item.quantity}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Payment Methods */}
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] overflow-hidden">
              <div className="p-5 border-b border-[#800000]/10">
                <h2 className="text-xl font-bold text-[#800000]">💳 Metode Pembayaran</h2>
              </div>
              
              <div className="p-5 space-y-3">
                {(['shopeepay', 'bank', 'qris', 'gopay', 'ovo', 'dana'] as PaymentMethod[]).map((method) => (
                  <label
                    key={method}
                    className={`flex items-center justify-between p-4 rounded-xl cursor-pointer transition-all duration-200 ${
                      selectedPayment === method
                        ? 'border-2 border-[#800000] bg-[#fff2f2] shadow-md'
                        : 'border-2 border-gray-200 hover:border-[#800000]/40 hover:bg-[#fff2f2]/50'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="paymentMethod"
                        value={method}
                        checked={selectedPayment === method}
                        onChange={() => setSelectedPayment(method)}
                        className="w-4 h-4 accent-[#800000]"
                      />
                      <span className="text-2xl">{getPaymentIcon(method)}</span>
                      <span className="font-medium text-gray-700">{getPaymentLabel(method)}</span>
                    </div>
                    {selectedPayment === method && (
                      <span className="text-[#800000] text-sm font-semibold">✓ Dipilih</span>
                    )}
                  </label>
                ))}
              </div>
            </div>
          </div>
          
          {/* Summary */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-[0_20px_35px_-12px_rgba(0,0,0,0.35)] sticky top-24 overflow-hidden">
              <div className="p-5 border-b border-[#800000]/10 bg-gradient-to-r from-[#800000]/5 to-transparent">
                <h2 className="text-xl font-bold text-[#800000]">💰 Ringkasan Pembayaran</h2>
              </div>
              
              <div className="p-5 space-y-3">
                {checkoutItems.map((item, idx) => (
                  <div key={idx} className="flex justify-between text-sm">
                    <span className="text-gray-600 truncate max-w-[200px]">{item.productName} ({getDurationLabel(item.durationType)} × {item.quantity})</span>
                    <span className="font-medium text-gray-800">{formatRupiah(item.totalPrice)}</span>
                  </div>
                ))}
                
                <div className="border-t border-gray-100 pt-4 mt-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-gray-800">Total Tagihan</span>
                    <span className="font-bold text-2xl text-[#800000]">{formatRupiah(getGrandTotal())}</span>
                  </div>
                </div>
                
                <div className="bg-[#fff2f2] p-4 rounded-xl mt-4 border border-[#800000]/10">
                  <p className="font-semibold text-[#800000] text-sm">⚠️ Informasi Penting:</p>
                  <p className="text-xs text-gray-600 mt-1">Setelah melakukan pembayaran, pesanan Anda akan menunggu konfirmasi admin. Link akses akan diberikan setelah admin mengonfirmasi pembayaran Anda.</p>
                </div>
                
                <button
                  onClick={handlePayment}
                  disabled={processing}
                  className="w-full bg-[#800000] text-white py-3 rounded-xl font-bold hover:bg-[#600000] disabled:bg-gray-300 disabled:cursor-not-allowed transition-all shadow-md hover:shadow-lg mt-4"
                >
                  {processing ? '⏳ Memproses...' : `✅ Bayar ${formatRupiah(getGrandTotal())}`}
                </button>
              </div>
            </div>
          </div>
        </div>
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
    </div>
  )
}