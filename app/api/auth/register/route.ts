// app/api/auth/register/route.ts
import { NextResponse } from 'next/server'
import { prisma } from '@/app/lib/prisma'
import { hashPassword } from '@/app/lib/auth'

export async function POST(request: Request) {
  const { username, email, password, confirmPassword } = await request.json()
  
  if (password !== confirmPassword) {
    return NextResponse.json({ error: 'Passwords do not match' }, { status: 400 })
  }
  
  const existingUser = await prisma.user.findFirst({
    where: { OR: [{ email }, { username }] }
  })
  
  if (existingUser) {
    return NextResponse.json({ error: 'User already exists' }, { status: 400 })
  }
  
  const hashedPassword = await hashPassword(password)
  
  await prisma.user.create({
    data: {
      username,
      email,
      password: hashedPassword,
      role: 'USER'
    }
  })
  
  return NextResponse.json({ success: true })
}