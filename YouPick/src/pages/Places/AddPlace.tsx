import { useState } from 'react'
import { Alert, Button, Drawer, Input, Spin } from 'antd'
import { v4 as uuidv4 } from 'uuid'
import { usePlaceDetails } from 'services/map_service'
import { Place, useCreatePlace } from 'services/place_service'
import { shootConfetti } from 'services/utils'

export type NewPlace = { kind: 'google'; placeId: string } | { kind: 'manual'; name: string }

interface AddPlaceProps {
    newPlace: NewPlace
    onClose: () => void
    onAdded: (placeId: string) => void
}

const MANUAL_FIELDS = [
    { key: 'name', label: 'Name' },
    { key: 'vicinity', label: 'Street address' },
    { key: 'website', label: 'Website URL' },
    { key: 'url', label: 'Google Maps URL' },
] as const

const AddPlace = ({ newPlace, onClose, onAdded }: AddPlaceProps) => {
    const isManual = newPlace.kind === 'manual'
    const { data: googlePlace, isError } = usePlaceDetails(isManual ? null : newPlace.placeId)
    const [manualPlace, setManualPlace] = useState<Place>(() => ({
        place_id: uuidv4(),
        name: isManual ? newPlace.name : '',
    }))
    const createPlace = useCreatePlace()
    const place: Place | undefined = isManual ? manualPlace : googlePlace

    return (
        <Drawer
            open
            placement="bottom"
            height="auto"
            title={isManual ? 'Add a place' : 'Add this place?'}
            onClose={onClose}
        >
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    maxWidth: '480px',
                    margin: '0 auto',
                }}
            >
                {isManual ? (
                    MANUAL_FIELDS.map(({ key, label }) => (
                        <label key={key}>
                            {label}
                            <Input
                                value={manualPlace[key] ?? ''}
                                onChange={e =>
                                    setManualPlace(p => ({ ...p, [key]: e.target.value }))
                                }
                            />
                        </label>
                    ))
                ) : isError ? (
                    <Alert type="error" message="Couldn't get this place from Google. Try again." />
                ) : googlePlace ? (
                    <div>
                        <strong style={{ fontSize: '22px' }}>{googlePlace.name}</strong>
                        <div>{googlePlace.vicinity}</div>
                    </div>
                ) : (
                    <Spin />
                )}
                {createPlace.isError ? (
                    <Alert type="error" message="That didn't save. Try again." />
                ) : null}
                <Button
                    type="primary"
                    block
                    disabled={!place?.name.trim()}
                    loading={createPlace.isLoading}
                    onClick={() => {
                        if (place) {
                            createPlace.mutate(place, {
                                onSuccess: () => {
                                    shootConfetti()
                                    onAdded(place.place_id)
                                },
                            })
                        }
                    }}
                >
                    Add place
                </Button>
            </div>
        </Drawer>
    )
}

export default AddPlace
