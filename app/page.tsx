import { api } from '@/lib/eden'

export default async function Home() {
    const start = Date.now()
    const message = await api.get()
    const end = Date.now()
    const elapsed = end - start

    return <div>{message.data} {elapsed}ms</div>
}