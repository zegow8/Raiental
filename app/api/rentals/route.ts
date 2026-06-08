import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function POST(request: Request) {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const user = JSON.parse(userCookie)
    const { items, paymentMethod } = await request.json()
    
    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'No items to rent' }, { status: 400 })
    }
    
    const rentals = []
    
    for (const item of items) {
      const product = await prisma.product.findUnique({
        where: { id: item.productId }
      })
      
      if (!product) {
        return NextResponse.json({ error: `Product ${item.productId} not found` }, { status: 404 })
      }
      
      // Hitung total harga
      let pricePerUnit = 0
      switch (item.durationType) {
        case 'per_hour':
          pricePerUnit = product.pricePerHour
          break
        case 'per_day':
          pricePerUnit = product.pricePerDay
          break
        case 'per_week':
          pricePerUnit = product.pricePerWeek
          break
        case 'per_month':
          pricePerUnit = product.pricePerMonth
          break
        default:
          pricePerUnit = product.pricePerWeek
      }
      
      const totalPrice = pricePerUnit * item.quantity
      
      const rental = await prisma.rental.create({
        data: {
          userId: user.id,
          productId: item.productId,
          quantity: item.quantity,
          durationType: item.durationType,
          totalPrice: totalPrice,
          status: 'MENUNGGU_KONFIRMASI',
          paymentMethod: paymentMethod || 'bank'
        }
      })
      
      rentals.push(rental)
      
      // Hapus dari cart
      if (item.cartId) {
        await prisma.cart.delete({ where: { id: item.cartId } })
      }
    }
    
    return NextResponse.json({ success: true, rentals })
  } catch (error) {
    console.error('Error creating rental:', error)
    return NextResponse.json({ error: 'Failed to create rental' }, { status: 500 })
  }
}