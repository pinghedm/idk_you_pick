import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { collection, deleteField, doc, getDocs, writeBatch } from 'firebase/firestore/lite'
import { db, useCurrentUser } from 'services/firebase'

export interface Visit {
    id: string
    user_id: string
    date: string // YYYY-MM-DD, whatever day it was locally
    rating: number | null
    ordered: string
    note: string
}

export type VisitDraft = Omit<Visit, 'user_id'>

const visitsPath = (placeId: string) => `places/${placeId}/visits`

export const newVisitId = (placeId: string) => doc(collection(db, visitsPath(placeId))).id

export const daysAgo = (days: number) => {
    const date = new Date()
    date.setDate(date.getDate() - days)
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const today = () => daysAgo(0)

export const formatVisitDate = (date: string) => {
    const [year, month, day] = date.split('-').map(Number)
    return new Date(year, month - 1, day).toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: year === new Date().getFullYear() ? undefined : 'numeric',
    })
}

const fetchVisits = async (placeId: string) => {
    const result = await getDocs(collection(db, visitsPath(placeId)))
    return result.docs
        .map(d => d.data() as Visit)
        .sort((a, b) => b.date.localeCompare(a.date) || a.user_id.localeCompare(b.user_id))
}

export const useVisits = (placeId: string) =>
    useQuery({ queryKey: ['visits', placeId], queryFn: () => fetchVisits(placeId) })

const useVisitMutation = <T,>(placeId: string, mutate: (userId: string, arg: T) => Promise<void>) => {
    const authUser = useCurrentUser()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (arg: T) => {
            if (!authUser) {
                throw Error('Not Logged In')
            }
            await mutate(authUser.uid, arg)
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: ['visits', placeId] })
            queryClient.invalidateQueries({ queryKey: ['places'] })
            queryClient.invalidateQueries({ queryKey: ['userPlaces', authUser?.uid] })
        },
    })
}

export const useSaveVisit = (placeId: string) =>
    useVisitMutation(placeId, async (userId, draft: VisitDraft) => {
        const others = (await fetchVisits(placeId)).filter(v => v.id !== draft.id)
        const batch = writeBatch(db)
        batch.set(doc(db, visitsPath(placeId), draft.id), { ...draft, user_id: userId })
        batch.update(doc(db, 'places', placeId), {
            last_visited: [draft.date, ...others.map(v => v.date)].sort().pop(),
        })
        // my most recent visit also sets my overall rating
        const isMyLatest = !others.some(v => v.user_id === userId && v.date > draft.date)
        if (draft.rating && isMyLatest) {
            batch.set(
                doc(db, `users/${userId}/places/${placeId}`),
                { rating: draft.rating, place_id: placeId, user_id: userId },
                { merge: true },
            )
        }
        await batch.commit()
    })

export const useDeleteVisit = (placeId: string) =>
    useVisitMutation(placeId, async (_userId, visitId: string) => {
        const others = (await fetchVisits(placeId)).filter(v => v.id !== visitId)
        const batch = writeBatch(db)
        batch.delete(doc(db, visitsPath(placeId), visitId))
        batch.update(doc(db, 'places', placeId), {
            last_visited: others.length ? others[0].date : deleteField(),
        })
        await batch.commit()
    })
