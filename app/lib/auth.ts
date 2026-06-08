// app/lib/auth.ts
import bcrypt from 'bcryptjs'
import { prisma } from './prisma'

export async function hashPassword(password: string) {
  const salt = await bcrypt.genSalt(10)
  return bcrypt.hash(password, salt)
}

export async function comparePassword(password: string, hash: string) {
  return bcrypt.compare(password, hash)
}

// Buat session sederhana (pake cookie random)
export function generateSessionId() {
  return Math.random().toString(36).substring(2) + Date.now().toString(36)
}

export async function getUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email } })
}