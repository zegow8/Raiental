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
    
    const userData = JSON.parse(userCookie)
    const { username, email } = await request.json()
    
    // Cek apakah email sudah dipakai user lain
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [{ email }],
        NOT: { id: userData.id }
      }
    })
    
    if (existingUser) {
      return NextResponse.json({ error: 'Email sudah digunakan' }, { status: 400 })
    }
    
    const updated = await prisma.user.update({
      where: { id: userData.id },
      data: { username, email }
    })
    
    // Update cookie
    const newUserData = {
      id: updated.id,
      email: updated.email,
      username: updated.username,
      role: updated.role
    }
    
    const response = NextResponse.json({ success: true, user: newUserData })
    response.cookies.set('user', JSON.stringify(newUserData), {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7
    })
    
    return response
  } catch (error) {
    return NextResponse.json({ error: 'Failed to update user' }, { status: 500 })
  }
}