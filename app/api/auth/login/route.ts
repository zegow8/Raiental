import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import bcrypt from 'bcryptjs'

export async function POST(request: Request) {
  const { email, password } = await request.json()
  
  console.log('🔐 Login attempt:', email)
  
  const user = await prisma.user.findUnique({
    where: { email }
  })
  
  if (!user) {
    return NextResponse.json({ error: 'Email tidak ditemukan' }, { status: 401 })
  }
  
  const isValid = await bcrypt.compare(password, user.password)
  
  if (!isValid) {
    return NextResponse.json({ error: 'Password salah' }, { status: 401 })
  }
  
  // Simpan data user di cookie (tanpa JWT)
  const userData = {
    id: user.id,
    email: user.email,
    username: user.username,
    role: user.role
  }
  
  const response = NextResponse.json({
    success: true,
    role: user.role,
    redirect: user.role === 'ADMIN' ? '/dashboard/admin' : '/dashboard/user'
  })
  
  // Set cookie dengan data user (encoded)
  response.cookies.set('user', JSON.stringify(userData), {
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 7 // 7 hari
  })
  
  console.log('✅ Login success for:', email)
  return response
}