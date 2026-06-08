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
    
    const totalUsers = await prisma.user.count()
    const totalOrders = await prisma.rental.count()
    const totalActive = await prisma.rental.count({ where: { status: 'AKTIF' } })
    const totalExpired = await prisma.rental.count({ where: { status: 'KADALUARSA' } })
    const totalPending = await prisma.rental.count({ where: { status: 'MENUNGGU_KONFIRMASI' } })
    
    // ✅ Income hanya dari rental yang sudah dikonfirmasi (AKTIF atau KADALUARSA)
    const confirmedRentals = await prisma.rental.findMany({
      where: {
        status: { in: ['AKTIF', 'KADALUARSA'] }
      }
    })
    const totalIncome = confirmedRentals.reduce((sum: number, r: { totalPrice: number }) => sum + r.totalPrice, 0)
    
    return NextResponse.json({
      totalUsers,
      totalIncome,
      totalOrders,
      totalActive,
      totalExpired,
      totalPending
    })
  } catch (error) {
    console.error('Error fetching stats:', error)
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}