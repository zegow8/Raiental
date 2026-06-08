import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function PUT(request: Request) {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const user = JSON.parse(userCookie)
    const { cartId, quantity, durationType, isChecked } = await request.json()
    
    const cartItem = await prisma.cart.findFirst({
      where: { id: cartId, userId: user.id }
    })
    
    if (!cartItem) {
      return NextResponse.json({ error: 'Cart item not found' }, { status: 404 })
    }
    
    const updated = await prisma.cart.update({
      where: { id: cartId },
      data: {
        ...(quantity !== undefined && { quantity }),
        ...(durationType && { durationType }),
        ...(isChecked !== undefined && { isChecked })
      }
    })
    
    return NextResponse.json(updated)
  } catch (error) {
    console.error('Error updating cart:', error)
    return NextResponse.json({ error: 'Failed to update cart' }, { status: 500 })
  }
}