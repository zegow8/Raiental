import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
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
    
    const { id } = await params
    
    const rental = await prisma.rental.findUnique({
      where: { id: id },
      include: { product: true }
    })
    
    if (!rental) {
      return NextResponse.json({ error: 'Rental not found' }, { status: 404 })
    }
    
    // ✅ Waktu mulai adalah SAAT INI (admin klik konfirmasi)
    const startDate = new Date()
    let endDate = new Date(startDate)
    
    // Hitung endDate berdasarkan durasi
    switch (rental.durationType) {
      case 'per_hour':
        endDate.setHours(endDate.getHours() + rental.quantity)
        break
      case 'per_day':
        endDate.setDate(endDate.getDate() + rental.quantity)
        break
      case 'per_week':
        endDate.setDate(endDate.getDate() + (rental.quantity * 7))
        break
      case 'per_month':
        endDate.setMonth(endDate.getMonth() + rental.quantity)
        break
    }
    
    const updated = await prisma.rental.update({
      where: { id: id },
      data: {
        status: 'AKTIF',
        startDate: startDate,
        endDate: endDate
      }
    })
    
    // Format untuk response
    const formatDateTime = (date: Date) => {
      return date.toLocaleDateString('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    }
    
    return NextResponse.json({ 
      success: true, 
      rental: updated,
      message: `Pesanan dikonfirmasi! Masa sewa dimulai: ${formatDateTime(startDate)} - ${formatDateTime(endDate)}`
    })
  } catch (error) {
    console.error('Error confirming rental:', error)
    return NextResponse.json({ error: 'Failed to confirm rental' }, { status: 500 })
  }
}