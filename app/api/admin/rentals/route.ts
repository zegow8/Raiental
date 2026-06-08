import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function GET() {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const user = JSON.parse(userCookie)
    if (user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
    }
    
    // 🔥 UPDATE SEMUA RENTAL KADALUARSA DULU
    const now = new Date()
    
    const expiredRentals = await prisma.rental.findMany({
      where: {
        status: 'AKTIF',
        endDate: { lt: now }
      }
    })
    
    for (const rental of expiredRentals) {
      await prisma.rental.update({
        where: { id: rental.id },
        data: { status: 'KADALUARSA' }
      })
    }
    
    const allRentals = await prisma.rental.findMany({
      include: {
        user: { select: { username: true, email: true } },
        product: { select: { name: true, thumbnail: true, pricePerWeek: true } }
      },
      orderBy: { createdAt: 'desc' }
    })
    
    const pending = allRentals.filter((rental: { status: string }) => rental.status === 'MENUNGGU_KONFIRMASI')
    
    return NextResponse.json({ all: allRentals, pending })
  } catch (error) {
    console.error('Error fetching rentals:', error)
    return NextResponse.json({ error: 'Failed to fetch rentals' }, { status: 500 })
  }
}