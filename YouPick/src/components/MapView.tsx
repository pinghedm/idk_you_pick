import { useEffect, useRef, useState } from 'react'
import { Alert, Spin } from 'antd'
import { LatLng } from 'hooks/useMyLocation'
import { NYC } from 'services/map_service'
import { Score } from 'theme'

export interface MapPin {
    id: string
    name: string
    lat: number
    lng: number
    score: Score
}

interface MapViewProps {
    pins: MapPin[]
    selectedId?: string | null
    myLocation?: LatLng | null
    onSelect?: (id: string | null) => void
    onMapClick?: (location: { lat: number; lng: number }) => void
}

const MAP_STYLES = [
    { stylers: [{ saturation: -70 }] },
    { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
]

const pinIcon = ({ label, color }: Score, selected: boolean) => {
    const size = selected ? 46 : label ? 34 : 20
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 40 40"><circle cx="20" cy="20" r="18" fill="${color}" stroke="${
        selected ? '#000' : '#fff'
    }" stroke-width="3"/><text x="20" y="27.5" text-anchor="middle" font-family="Helvetica Neue,Helvetica,Arial,sans-serif" font-weight="700" font-size="21" fill="#fff">${label}</text></svg>`
    return {
        url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
        scaledSize: new window.google.maps.Size(size, size),
        anchor: new window.google.maps.Point(size / 2, size / 2),
    }
}

const MapView = ({ pins, selectedId, myLocation, onSelect, onMapClick }: MapViewProps) => {
    const containerRef = useRef<HTMLDivElement>(null)
    const markersRef = useRef<Map<string, any>>(new Map())
    const userMovedRef = useRef(false)
    const handlersRef = useRef({ onSelect, onMapClick })
    useEffect(() => {
        handlersRef.current = { onSelect, onMapClick }
    })
    const [map, setMap] = useState<any>(null)
    const [failed, setFailed] = useState(false)

    useEffect(() => {
        const markers = markersRef.current
        let cancelled = false
        window._mapsReady
            .then(() => {
                if (cancelled || !containerRef.current) {
                    return
                }
                const newMap = new window.google.maps.Map(containerRef.current, {
                    center: NYC,
                    zoom: 12,
                    styles: MAP_STYLES,
                    clickableIcons: false,
                    gestureHandling: 'greedy',
                    mapTypeControl: false,
                    streetViewControl: false,
                    fullscreenControl: false,
                })
                newMap.addListener('click', (e: any) => {
                    handlersRef.current.onSelect?.(null)
                    handlersRef.current.onMapClick?.({ lat: e.latLng.lat(), lng: e.latLng.lng() })
                })
                setMap(newMap)
            })
            .catch(() => {
                if (!cancelled) {
                    setFailed(true)
                }
            })
        return () => {
            cancelled = true
            markers.clear()
        }
    }, [])

    useEffect(() => {
        if (!map) {
            return
        }
        const markers = markersRef.current
        const pinIds = new Set(pins.map(p => p.id))
        markers.forEach((marker, id) => {
            if (!pinIds.has(id)) {
                marker.setMap(null)
                markers.delete(id)
            }
        })
        pins.forEach(pin => {
            let marker = markers.get(pin.id)
            if (!marker) {
                marker = new window.google.maps.Marker({ map })
                marker.addListener('click', () => handlersRef.current.onSelect?.(pin.id))
                markers.set(pin.id, marker)
            }
            const selected = pin.id === selectedId
            marker.setOptions({
                position: { lat: pin.lat, lng: pin.lng },
                title: pin.name,
                icon: pinIcon(pin.score, selected),
                zIndex: selected ? 1000 : Number(pin.score.label) || 0,
            })
        })
    }, [map, pins, selectedId])

    // Keep everything in frame until someone takes over the map
    useEffect(() => {
        if (!map || !pins.length || userMovedRef.current) {
            return
        }
        const bounds = new window.google.maps.LatLngBounds()
        pins.forEach(({ lat, lng }) => bounds.extend({ lat, lng }))
        map.fitBounds(bounds, 48)
        const listener = window.google.maps.event.addListenerOnce(map, 'idle', () => {
            if (map.getZoom() > 16) {
                map.setZoom(16)
            }
        })
        return () => listener.remove()
    }, [map, pins])

    // Declared after the fit above so that this one wins
    useEffect(() => {
        if (!map || !myLocation) {
            return
        }
        userMovedRef.current = true
        const marker = new window.google.maps.Marker({
            map,
            position: myLocation,
            title: 'You are here',
            zIndex: 2000,
            icon: {
                path: window.google.maps.SymbolPath.CIRCLE,
                scale: 7,
                fillColor: '#000',
                fillOpacity: 1,
                strokeColor: '#fff',
                strokeWeight: 4,
            },
        })
        map.setCenter(myLocation)
        map.setZoom(14)
        return () => marker.setMap(null)
    }, [map, myLocation])

    const takeOver = () => {
        userMovedRef.current = true
    }

    if (failed) {
        return (
            <Alert
                type="warning"
                title="Google Maps didn't load. Check your connection or ad blocker, then refresh."
                style={{ margin: '16px' }}
            />
        )
    }
    return (
        <div
            style={{ position: 'relative', width: '100%', height: '100%' }}
            onPointerDownCapture={takeOver}
            onWheelCapture={takeOver}
        >
            <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
            {map ? null : <Spin style={{ position: 'absolute', top: '45%', left: '50%' }} />}
        </div>
    )
}

export default MapView
