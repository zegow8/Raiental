import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams
    const search = searchParams.get('search') || ''
    const category = searchParams.get('category') || ''
    const sortPrice = searchParams.get('sortPrice') || ''

    let whereClause: any = {}

    if (search) {
      whereClause.name = {
        contains: search,
        mode: 'insensitive'
      }
    }

    if (category) {
      whereClause.category = category
    }

    let orderBy: any = {}
    if (sortPrice === 'asc') {
      orderBy = { pricePerWeek: 'asc' }
    } else if (sortPrice === 'desc') {
      orderBy = { pricePerWeek: 'desc' }
    } else {
      orderBy = { createdAt: 'desc' }
    }

    const products = await prisma.product.findMany({
      where: whereClause,
      orderBy: orderBy
    })

    return NextResponse.json(products)
  } catch (error) {
    console.error('Error fetching products:', error)
    return NextResponse.json([], { status: 500 })
  }
}

export async function POST(request: Request) {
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
    
    const body = await request.json()
    const { name, category, pricePerHour, pricePerDay, pricePerWeek, pricePerMonth, accessLink, thumbnail, description } = body
    
    const product = await prisma.product.create({
      data: {
        name,
        category,
        pricePerHour: Number(pricePerHour),
        pricePerDay: Number(pricePerDay),
        pricePerWeek: Number(pricePerWeek),
        pricePerMonth: Number(pricePerMonth),
        accessLink,
        thumbnail,
        description
      }
    })
    
    return NextResponse.json(product)
  } catch (error) {
    console.error('Error creating product:', error)
    return NextResponse.json({ error: 'Failed to create product' }, { status: 500 })
  }
}