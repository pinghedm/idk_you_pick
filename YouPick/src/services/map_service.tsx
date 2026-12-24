import { useQuery } from '@tanstack/react-query'

export const NYC = { lat: 40.7128, lng: -74.006 }
const defaultBounds = {
    north: NYC.lat + 0.1,
    south: NYC.lat - 0.1,
    east: NYC.lng + 0.1,
    west: NYC.lng - 0.1,
}
const PLACE_FIELDS = ['name', 'vicinity', 'website', 'place_id', 'url', 'geometry']

interface PlacePredictionRequest {
    bounds: { north: number; south: number; east: number; west: number }
    componentRestrictions: { country: string }
    strictBounds: boolean
    types: string[]
    input: string
}

interface PredictionResult {
    description: string
    place_id: string
}

interface GooglePlaceResult {
    name?: string
    vicinity?: string // this is the short address, just street number and name
    website?: string // this is the url that google thinks is the places
    place_id?: string
    url?: string // this is the url to google maps page on the place
    geometry?: { location?: { lat: () => number; lng: () => number } }
}

declare global {
    interface Window {
        google: any
        _mapsReady: Promise<void>
        _googlePlacesAutoComplete: {
            getPlacePredictions: (
                request: PlacePredictionRequest,
            ) => Promise<{ predictions: PredictionResult[] }>
        }
        _googlePlacesService: {
            getDetails: (
                request: { placeId: string; fields: string[] },
                callback: (result: GooglePlaceResult | null, status: string) => void,
            ) => void
        }
        _googlePlacesServiceStatus: Record<string, string>
    }
}

const PLACE_PREDICTION_DEFAULT_OPTIONS: Omit<PlacePredictionRequest, 'input'> = {
    bounds: defaultBounds,
    componentRestrictions: { country: 'us' },
    strictBounds: true,
    types: ['restaurant', 'bar'],
}

export const useAutocompleteSuggestions = (query: string, enabled: boolean) =>
    useQuery({
        queryKey: ['G_placeAutocomplete', query],
        queryFn: async () => {
            await window._mapsReady
            return window._googlePlacesAutoComplete.getPlacePredictions({
                input: query,
                ...PLACE_PREDICTION_DEFAULT_OPTIONS,
            })
        },
        enabled,
    })

const getDetails = async (placeId: string, fields: string[]): Promise<GooglePlaceResult> => {
    await window._mapsReady
    return new Promise((resolve, reject) => {
        window._googlePlacesService.getDetails({ placeId, fields }, (place, status) => {
            if (place && status === window._googlePlacesServiceStatus.OK) {
                resolve(place)
            } else {
                reject(new Error(`Google place lookup failed: ${status}`))
            }
        })
    })
}

export const fetchPlaceLocation = async (placeId: string) => {
    const location = (await getDetails(placeId, ['geometry'])).geometry?.location
    return location ? { lat: location.lat(), lng: location.lng() } : null
}

export const usePlaceDetails = (placeId: string | null) =>
    useQuery({
        queryKey: ['G_getPlaceDetails', placeId],
        queryFn: async () => {
            const { geometry, ...place } = await getDetails(placeId ?? '', PLACE_FIELDS)
            return {
                ...place,
                name: place.name ?? '',
                place_id: place.place_id ?? placeId ?? '',
                lat: geometry?.location?.lat(),
                lng: geometry?.location?.lng(),
            }
        },
        enabled: !!placeId,
    })
