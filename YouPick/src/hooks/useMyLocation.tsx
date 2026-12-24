import { useState } from 'react'

export interface LatLng {
    lat: number
    lng: number
}

// remembered so switching pages doesn't turn it off
let lastLocation: LatLng | null = null

export default function useMyLocation() {
    const [location, setLocation] = useState(lastLocation)
    const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle')

    const update = (next: LatLng | null) => {
        lastLocation = next
        setLocation(next)
    }
    const toggle = () => {
        if (location) {
            update(null)
            return
        }
        setStatus('loading')
        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                update({ lat: coords.latitude, lng: coords.longitude })
                setStatus('idle')
            },
            () => setStatus('error'),
            { timeout: 10000, maximumAge: 60000 },
        )
    }

    // browsers only share location over https (or on localhost)
    const available = window.isSecureContext && 'geolocation' in navigator
    return { location, status, toggle, available }
}

export type MyLocation = ReturnType<typeof useMyLocation>

export const milesBetween = (a: LatLng, b: LatLng) => {
    const rad = (degrees: number) => (degrees * Math.PI) / 180
    const h =
        Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
        Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lng - a.lng) / 2) ** 2
    return 2 * 3959 * Math.asin(Math.sqrt(h))
}

// places that aren't on the map yet have no distance, and sort last
export const distanceTo = (from: LatLng | null, place: { lat?: number; lng?: number }) =>
    from && place.lat !== undefined && place.lng !== undefined
        ? milesBetween(from, { lat: place.lat, lng: place.lng })
        : undefined

export const formatMiles = (miles: number) => `${miles.toFixed(miles < 10 ? 1 : 0)} mi`
