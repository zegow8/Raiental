import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function GET() {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json({ count: 0 })
    }
    
    const user = JSON.parse(userCookie)
    
    const cartCount = await prisma.cart.count({
      where: { userId: user.id }
    })
    
    return NextResponse.json({ count: cartCount })
  } catch (error) {
    console.error('Error fetching cart count:', error)
    return NextResponse.json({ count: 0 })
  }
}