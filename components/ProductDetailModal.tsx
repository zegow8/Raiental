// app/components/ProductDetailModal.tsx
'use client'

interface Product {
  id: string
  name: string
  category: string
  pricePerHour: number
  pricePerDay: number
  pricePerWeek: number
  pricePerMonth: number
  thumbnail: string
  description: string
  accessLink: string
}

interface Props {
  product: Product
  onClose: () => void
  onAddToCart: (productId: string) => void
}

export default function ProductDetailModal({ product, onClose, onAddToCart }: Props) {
  const formatRupiah = (number: number) => {
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(number)
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fadeIn">
      <div className="bg-white rounded-2xl max-w-2xl w-full mx-4 overflow-hidden shadow-[0_30px_50px_-15px_rgba(0,0,0,0.5)] animate-slideUp">
        {/* Image Section */}
        <div className="relative">
          <img 
            src={product.thumbnail} 
            alt={product.name} 
            className="w-full h-64 object-cover group-hover:scale-105 transition-transform duration-500" 
          />
          <button 
            onClick={onClose} 
            className="absolute top-4 right-4 bg-white/90 hover:bg-white rounded-full p-2 transition-all duration-200 hover:scale-110 shadow-md"
          >
            <svg className="w-5 h-5 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
          
          {/* Category Badge */}
          <div className="absolute bottom-4 left-4">
            <span className="bg-[#800000]/90 backdrop-blur-sm text-white px-3 py-1 rounded-full text-xs font-medium">
              {product.category === 'game' ? '🎮 Game' : '📱 Aplikasi Android'}
            </span>
          </div>
        </div>
        
        {/* Content Section */}
        <div className="p-6">
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{product.name}</h2>
          <p className="text-gray-500 text-sm leading-relaxed mb-5">{product.description}</p>
          
          {/* Price Cards */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {product.pricePerHour > 0 && (
              <div className="bg-[#fff2f2] p-3 rounded-xl border border-[#800000]/10 hover:border-[#800000]/30 transition-all duration-200">
                <p className="text-xs text-gray-500 mb-1">Per Jam</p>
                <p className="font-bold text-[#800000]">{formatRupiah(product.pricePerHour)}</p>
              </div>
            )}
            <div className="bg-[#fff2f2] p-3 rounded-xl border border-[#800000]/10 hover:border-[#800000]/30 transition-all duration-200">
              <p className="text-xs text-gray-500 mb-1">Per Hari</p>
              <p className="font-bold text-[#800000]">{formatRupiah(product.pricePerDay)}</p>
            </div>
            <div className="bg-[#fff2f2] p-3 rounded-xl border border-[#800000]/10 hover:border-[#800000]/30 transition-all duration-200">
              <p className="text-xs text-gray-500 mb-1">Per Minggu</p>
              <p className="font-bold text-[#800000]">{formatRupiah(product.pricePerWeek)}</p>
            </div>
            {product.pricePerMonth > 0 && (
              <div className="bg-[#fff2f2] p-3 rounded-xl border border-[#800000]/10 hover:border-[#800000]/30 transition-all duration-200">
                <p className="text-xs text-gray-500 mb-1">Per Bulan</p>
                <p className="font-bold text-[#800000]">{formatRupiah(product.pricePerMonth)}</p>
              </div>
            )}
          </div>
          
          {/* Action Buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => {
                onAddToCart(product.id)
                onClose()
              }}
              className="flex-1 bg-[#800000] text-white py-3 rounded-xl font-bold hover:bg-[#600000] transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              🛒 Tambah ke Keranjang
            </button>
            <button
              onClick={onClose}
              className="px-5 py-3 rounded-xl font-medium text-gray-600 hover:text-gray-800 hover:bg-gray-100 transition-all duration-200"
            >
              Tutup
            </button>
          </div>
        </div>
      </div>

      {/* CSS Animations */}
      <style jsx>{`
        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(30px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-fadeIn {
          animation: fadeIn 0.2s ease-out;
        }
        
        .animate-slideUp {
          animation: slideUp 0.3s ease-out;
        }
      `}</style>
    </div>
  )
}