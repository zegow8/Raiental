import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { cookies } from 'next/headers'

export async function GET() {
  const cookieStore = await cookies()
  const userCookie = cookieStore.get('user')?.value
  
  if (!userCookie) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  
  const user = JSON.parse(userCookie)
  if (user.role !== 'ADMIN') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  
  const users = await prisma.user.findMany({
    select: { id: true, username: true, email: true, role: true }
  })
  
  return NextResponse.json(users)
}