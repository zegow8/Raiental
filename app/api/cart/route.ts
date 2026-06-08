import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

// GET - ambil semua isi cart user
export async function GET() {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json([])
    }
    
    const user = JSON.parse(userCookie)
    
    const cart = await prisma.cart.findMany({
      where: { userId: user.id },
      include: {
        product: true
      },
      orderBy: { createdAt: 'desc' }
    })
    
    return NextResponse.json(cart)
  } catch (error) {
    console.error('Error fetching cart:', error)
    return NextResponse.json([])
  }
}

// POST - tambah item ke cart
export async function POST(request: Request) {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const user = JSON.parse(userCookie)
    const { productId, durationType, quantity } = await request.json()
    
    // Cek apakah produk sudah ada di cart
    const existingItem = await prisma.cart.findFirst({
      where: {
        userId: user.id,
        productId: productId,
        durationType: durationType
      }
    })
    
    if (existingItem) {
      // Update quantity jika sudah ada
      const updated = await prisma.cart.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + (quantity || 1) }
      })
      return NextResponse.json(updated)
    }
    
    // Buat item baru
    const newItem = await prisma.cart.create({
      data: {
        userId: user.id,
        productId: productId,
        durationType: durationType || 'per_week',
        quantity: quantity || 1,
        isChecked: true
      }
    })
    
    return NextResponse.json(newItem)
  } catch (error) {
    console.error('Error adding to cart:', error)
    return NextResponse.json({ error: 'Failed to add to cart' }, { status: 500 })
  }
}

// DELETE - hapus item dari cart
export async function DELETE(request: Request) {
  try {
    const cookieStore = await cookies()
    const userCookie = cookieStore.get('user')?.value
    
    if (!userCookie) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    
    const user = JSON.parse(userCookie)
    const { searchParams } = new URL(request.url)
    const cartId = searchParams.get('id')
    
    if (!cartId) {
      return NextResponse.json({ error: 'Cart ID required' }, { status: 400 })
    }
    
    // Pastikan cart item milik user ini
    const cartItem = await prisma.cart.findFirst({
      where: { id: cartId, userId: user.id }
    })
    
    if (!cartItem) {
      return NextResponse.json({ error: 'Cart item not found' }, { status: 404 })
    }
    
    await prisma.cart.delete({ where: { id: cartId } })
    
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error removing from cart:', error)
    return NextResponse.json({ error: 'Failed to remove from cart' }, { status: 500 })
  }
}