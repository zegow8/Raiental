'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function HomePage() {
  const router = useRouter()
  
  useEffect(() => {
    // Cek cookie user
    const cookies = document.cookie.split('; ')
    const userCookie = cookies.find(row => row.startsWith('user='))
    
    if (userCookie) {
      try {
        const user = JSON.parse(decodeURIComponent(userCookie.split('=')[1]))
        if (user.role === 'ADMIN') {
          router.replace('/dashboard/admin')
        } else {
          router.replace('/dashboard/user')
        }
      } catch {
        router.replace('/login')
      }
    } else {
      router.replace('/login')
    }
  }, [])
  
  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
    </div>
  )
}