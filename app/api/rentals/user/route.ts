import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function GET() {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json([])
    }
    
    const user = JSON.parse(userCookie)
    
    // 🔥 FORCE UPDATE SEMUA YANG KADALUARSA
    const now = new Date()
    
    // Cari semua rental AKTIF yang endDate-nya SUDAH LEWAT
    const expiredRentals = await prisma.rental.findMany({
      where: {
        userId: user.id,
        status: 'AKTIF',
        endDate: {
          lt: now
        }
      }
    })
    
    // Update satu per satu
    for (const rental of expiredRentals) {
      await prisma.rental.update({
        where: { id: rental.id },
        data: { status: 'KADALUARSA' }
      })
    }
    
    // Ambil semua rentals fresh dari database
    const rentals = await prisma.rental.findMany({
      where: { userId: user.id },
      include: {
        product: true
      },
      orderBy: { createdAt: 'desc' }
    })
    
    return NextResponse.json(rentals)
  } catch (error) {
    console.error('Error fetching rentals:', error)
    return NextResponse.json([])
  }
}