import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { db, useCurrentUser } from 'services/firebase'
import { doc, setDoc, updateDoc, getDocs, collection, writeBatch } from 'firebase/firestore/lite'
import { fetchPlaceLocation } from 'services/map_service'

export interface Place {
    place_id: string
    name: string
    vicinity?: string
    url?: string
    website?: string
    addedBy?: string
    lat?: number
    lng?: number
    last_visited?: string // YYYY-MM-DD, kept up to date by visit_service
}

export interface UserPlaceInfo {
    user_id: string
    place_id: string
    desire: number | null
    rating: number | null
    hard_no: boolean
    notes?: string
    tags?: string[]
}

export type UserPlaceInfoPatch = Partial<Omit<UserPlaceInfo, 'user_id' | 'place_id'>>

const EMPTY_INFO = { desire: null, rating: null, hard_no: false, notes: '', tags: [] }

const fetchPlaces = async () => {
    const result = await getDocs(collection(db, 'places'))
    return result.docs.map(d => d.data() as Place)
}

const fetchUserPlaceInfos = async (userId: string) => {
    const result = await getDocs(collection(db, `users/${userId}/places`))
    return result.docs.map(d => ({ ...EMPTY_INFO, ...(d.data() as UserPlaceInfo) }))
}

// TODO: paginate?
export const usePlaces = () => useQuery({ queryKey: ['places'], queryFn: fetchPlaces })

export const useCreatePlace = () => {
    const authUser = useCurrentUser()
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async (place: Place) => {
            if (!authUser) {
                throw Error('Not Logged In')
            }
            // firestore refuses undefined values
            const defined = Object.fromEntries(
                Object.entries(place).filter(([, value]) => value !== undefined),
            )
            const placeToAdd = { ...defined, addedBy: authUser.uid } as Place
            await setDoc(doc(db, 'places', place.place_id), placeToAdd)
            return placeToAdd
        },
        onSuccess: place => {
            queryClient.setQueryData<Place[]>(['places'], old => [
                ...(old ?? []).filter(p => p.place_id !== place.place_id),
                place,
            ])
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['places'] }),
    })
}

export const useUpdatePlace = (placeId: string) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: (patch: Pick<Place, 'name' | 'vicinity' | 'website' | 'url'>) =>
            updateDoc(doc(db, 'places', placeId), patch),
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['places'] }),
    })
}

// Everyone's own scores and notes stay behind, so they come back if it's added again from google
export const useDeletePlace = (placeId: string) => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: async () => {
            // firestore doesn't delete subcollections along with their parent
            const visits = await getDocs(collection(db, `places/${placeId}/visits`))
            const batch = writeBatch(db)
            visits.forEach(visit => batch.delete(visit.ref))
            batch.delete(doc(db, 'places', placeId))
            await batch.commit()
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['places'] }),
    })
}

export const useSetPlaceLocation = () => {
    const queryClient = useQueryClient()
    return useMutation({
        mutationFn: ({ placeId, lat, lng }: { placeId: string; lat: number; lng: number }) =>
            updateDoc(doc(db, 'places', placeId), { lat, lng }),
        onSettled: () => queryClient.invalidateQueries({ queryKey: ['places'] }),
    })
}

// manually added places have a uuid instead of a google id
export const isGooglePlace = (placeId: string) =>
    !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(placeId)

const locationLookupsTried = new Set<string>()

// Places added before we stored coordinates get them looked up once, then saved
export const useBackfillLocations = (places: Place[] | undefined, enabled: boolean) => {
    const queryClient = useQueryClient()
    useEffect(() => {
        if (!enabled || !places) {
            return
        }
        let cancelled = false
        const run = async () => {
            for (const { place_id, lat } of places) {
                if (cancelled) {
                    return
                }
                if (
                    lat !== undefined ||
                    !isGooglePlace(place_id) ||
                    locationLookupsTried.has(place_id)
                ) {
                    continue
                }
                locationLookupsTried.add(place_id)
                try {
                    const location = await fetchPlaceLocation(place_id)
                    if (location) {
                        await updateDoc(doc(db, 'places', place_id), location)
                        queryClient.setQueryData<Place[]>(['places'], old =>
                            (old ?? []).map(p =>
                                p.place_id === place_id ? { ...p, ...location } : p,
                            ),
                        )
                    }
                } catch (error) {
                    console.warn('Could not look up location for', place_id, error)
                }
                // google throttles bursts of lookups
                await new Promise(resolve => setTimeout(resolve, 300))
            }
        }
        run()
        return () => {
            cancelled = true
        }
    }, [places, enabled, queryClient])
}

export const useMyUserPlaceInfos = () => {
    const authUser = useCurrentUser()
    return useQuery({
        queryKey: ['userPlaces', authUser?.uid],
        queryFn: () => fetchUserPlaceInfos(authUser?.uid ?? ''),
        enabled: !!authUser,
    })
}

// Only writes the fields in the patch, so it can't clobber the others
export const useUpdateUserPlaceInfo = (placeId: string) => {
    const authUser = useCurrentUser()
    const queryClient = useQueryClient()
    const queryKey = ['userPlaces', authUser?.uid]
    return useMutation({
        mutationFn: async (patch: UserPlaceInfoPatch) => {
            if (!authUser) {
                throw Error('Not Logged In')
            }
            await setDoc(
                doc(db, `users/${authUser.uid}/places/${placeId}`),
                { ...patch, place_id: placeId, user_id: authUser.uid },
                { merge: true },
            )
        },
        onMutate: async patch => {
            await queryClient.cancelQueries({ queryKey })
            queryClient.setQueryData<UserPlaceInfo[] | undefined>(queryKey, old => {
                if (!old || !authUser) {
                    return old
                }
                const current = old.find(info => info.place_id === placeId) ?? {
                    ...EMPTY_INFO,
                    place_id: placeId,
                    user_id: authUser.uid,
                }
                return [
                    ...old.filter(info => info.place_id !== placeId),
                    { ...current, ...patch },
                ]
            })
        },
        onSettled: () => queryClient.invalidateQueries({ queryKey }),
    })
}

export const useMultipleUserPlaceInfos = (userIds: string[]) => {
    const authUser = useCurrentUser()
    return useQuery({
        queryKey: ['findPlaces', [...userIds].sort()],
        queryFn: async () => {
            if (!authUser) {
                return []
            }
            return (await Promise.all([...userIds, authUser.uid].map(fetchUserPlaceInfos))).flat()
        },
        enabled: userIds.length > 0,
    })
}
