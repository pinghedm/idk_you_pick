import { useEffect, useRef, useState } from 'react'
import { Alert, Button, Drawer, Input, Select, Switch } from 'antd'
import { ArrowLeftOutlined } from '@ant-design/icons'
import styled from 'styled-components'
import Bullet from 'components/Bullet'
import MapView from 'components/MapView'
import ScorePicker from 'components/ScorePicker'
import {
    isGooglePlace,
    Place,
    UserPlaceInfo,
    useSetPlaceLocation,
    useUpdateUserPlaceInfo,
} from 'services/place_service'
import { useUsers } from 'services/user_service'
import { colors, getScore } from 'theme'
import EditPlace from './EditPlace'
import Visits from './Visits'

const Header = styled.header`
    position: sticky;
    top: 0;
    z-index: 1;
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 8px 16px 8px 8px;
    background: #000;
    color: #fff;
    h1 {
        flex: 1;
        min-width: 0;
        margin: 0;
        font-size: 22px;
        line-height: 1.15;
        overflow-wrap: anywhere;
    }
`

const Body = styled.div`
    display: flex;
    flex-direction: column;
    gap: 24px;
    padding: 16px;
`

const Links = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-top: 12px;
`

const directionsUrl = (place: Place) => {
    const params = new URLSearchParams({
        api: '1',
        destination:
            place.lat !== undefined && place.lng !== undefined
                ? `${place.lat},${place.lng}`
                : `${place.name} ${place.vicinity ?? ''}`,
    })
    if (isGooglePlace(place.place_id)) {
        params.set('destination_place_id', place.place_id)
    }
    return `https://www.google.com/maps/dir/?${params}`
}

const Notes = ({ saved, onSave }: { saved: string; onSave: (notes: string) => void }) => {
    const [notes, setNotes] = useState(saved)
    const latest = useRef({ notes, saved, onSave })
    useEffect(() => {
        latest.current = { notes, saved, onSave }
    })
    const save = () => {
        const { notes, saved, onSave } = latest.current
        if (notes !== saved) {
            onSave(notes)
        }
    }
    // leaving with the browser's back button never blurs the field
    useEffect(() => save, [])
    return (
        <Input.TextArea
            id="notes"
            autoSize={{ minRows: 3 }}
            placeholder="Sit in the back, skip the fries..."
            value={notes}
            onChange={e => setNotes(e.target.value)}
            onBlur={save}
        />
    )
}

const LocationPicker = ({ place, onClose }: { place: Place; onClose: () => void }) => {
    const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null)
    const setPlaceLocation = useSetPlaceLocation()
    return (
        <Drawer
            open
            placement="bottom"
            size="85%"
            title="Tap where it is"
            onClose={onClose}
            styles={{ body: { padding: 0 } }}
            footer={
                <Button
                    type="primary"
                    block
                    disabled={!location}
                    loading={setPlaceLocation.isPending}
                    onClick={() => {
                        if (location) {
                            setPlaceLocation.mutate(
                                { placeId: place.place_id, ...location },
                                { onSuccess: onClose },
                            )
                        }
                    }}
                >
                    {setPlaceLocation.isError ? "Didn't save, try again" : 'Save location'}
                </Button>
            }
        >
            <MapView
                pins={
                    location
                        ? [{ id: 'new', name: place.name, score: getScore(null), ...location }]
                        : []
                }
                selectedId="new"
                onMapClick={setLocation}
            />
        </Drawer>
    )
}

interface PlaceDetailProps {
    place: Place
    info: UserPlaceInfo | null
    allTags: string[]
    onBack: () => void
}

const PlaceDetail = ({ place, info, allTags, onBack }: PlaceDetailProps) => {
    const updateInfo = useUpdateUserPlaceInfo(place.place_id)
    const { data: users } = useUsers()
    const addedBy = users?.find(u => u.id === place.addedBy)
    const [pickingLocation, setPickingLocation] = useState(false)
    const [editing, setEditing] = useState(false)

    return (
        <>
            <Header>
                <Button
                    type="text"
                    aria-label="Back to places"
                    icon={<ArrowLeftOutlined style={{ color: '#fff', fontSize: '20px' }} />}
                    onClick={onBack}
                />
                <h1>{place.name}</h1>
                <Bullet score={getScore(info)} size={40} />
            </Header>
            <Body>
                <section>
                    <div>{place.vicinity}</div>
                    <Links>
                        <Button type="primary" href={directionsUrl(place)} target="_blank">
                            Directions
                        </Button>
                        {place.website ? (
                            <Button href={place.website} target="_blank">
                                Website
                            </Button>
                        ) : null}
                        {place.url ? (
                            <Button href={place.url} target="_blank">
                                Google Maps
                            </Button>
                        ) : null}
                        {place.lat === undefined || !isGooglePlace(place.place_id) ? (
                            <Button onClick={() => setPickingLocation(true)}>
                                {place.lat === undefined ? 'Put on map' : 'Move pin'}
                            </Button>
                        ) : null}
                        <Button onClick={() => setEditing(true)}>Edit</Button>
                    </Links>
                </section>

                {updateInfo.isError ? (
                    <Alert type="error" title="Your last change didn't save. Try again." />
                ) : null}

                {info?.hard_no ? null : (
                    <>
                        <ScorePicker
                            label="Rating"
                            helpText="Been there? How happy would you be to go again?"
                            color={colors.been}
                            value={info?.rating ?? null}
                            onChange={rating => updateInfo.mutate({ rating })}
                        />
                        {info?.rating ? null : (
                            <ScorePicker
                                label="Interest"
                                helpText="Haven't been? How much do you want to go?"
                                color={colors.interested}
                                value={info?.desire ?? null}
                                onChange={desire => updateInfo.mutate({ desire })}
                            />
                        )}
                    </>
                )}
                {info?.hard_no || !(info?.rating || info?.desire) ? (
                    <label style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <Switch
                            checked={info?.hard_no ?? false}
                            onChange={hard_no => updateInfo.mutate({ hard_no })}
                        />
                        <strong>Hard no</strong>
                    </label>
                ) : null}

                <div>
                    <label htmlFor="tags">
                        <strong>Tags</strong>
                    </label>
                    <Select
                        id="tags"
                        mode="tags"
                        style={{ width: '100%', marginTop: '6px' }}
                        placeholder="Add tags"
                        value={info?.tags ?? []}
                        options={allTags.map(value => ({ value }))}
                        onChange={(tags: string[]) =>
                            updateInfo.mutate({
                                tags: [...new Set(tags.map(t => t.trim()).filter(Boolean))],
                            })
                        }
                    />
                </div>

                <div>
                    <label htmlFor="notes">
                        <strong>Notes</strong>
                    </label>
                    <div style={{ marginTop: '6px' }}>
                        <Notes
                            saved={info?.notes ?? ''}
                            onSave={notes => updateInfo.mutate({ notes })}
                        />
                    </div>
                </div>

                <Visits placeId={place.place_id} users={users ?? []} />

                <div style={{ color: '#595959', fontSize: '14px' }}>
                    Added by {addedBy?.name || addedBy?.email || 'unknown user'}
                </div>
            </Body>
            {editing ? (
                <EditPlace
                    place={place}
                    onClose={() => setEditing(false)}
                    onRemoved={onBack}
                />
            ) : null}
            {pickingLocation ? (
                <LocationPicker place={place} onClose={() => setPickingLocation(false)} />
            ) : null}
        </>
    )
}

export default PlaceDetail
