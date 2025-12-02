import { env } from "@/env"
import { createAuthClient } from "better-auth/react"
export const { signIn, signUp, useSession } = createAuthClient({
    baseURL: process.env.NODE_ENV === "production" ? env.NEXT_PUBLIC_APP_URL : `http://${env.NEXT_PUBLIC_APP_URL}`
})