import { treaty } from '@elysiajs/eden'
import type { app } from '@/app/api/[[...slug]]/route'

const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'localhost:3000'
// this require .api to enter /api prefix
export const api = treaty<app>(baseUrl).api