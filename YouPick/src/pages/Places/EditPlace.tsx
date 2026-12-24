import { useState } from 'react'
import { Alert, Button, Drawer, Input, Popconfirm } from 'antd'
import { Place, useDeletePlace, useUpdatePlace } from 'services/place_service'

const FIELDS = [
    { key: 'name', label: 'Name' },
    { key: 'vicinity', label: 'Street address' },
    { key: 'website', label: 'Website URL' },
    { key: 'url', label: 'Google Maps URL' },
] as const

interface EditPlaceProps {
    place: Place
    onClose: () => void
    onRemoved: () => void
}

const EditPlace = ({ place, onClose, onRemoved }: EditPlaceProps) => {
    const [draft, setDraft] = useState({
        name: place.name,
        vicinity: place.vicinity ?? '',
        website: place.website ?? '',
        url: place.url ?? '',
    })
    const updatePlace = useUpdatePlace(place.place_id)
    const deletePlace = useDeletePlace(place.place_id)

    const save = () =>
        updatePlace.mutate(
            {
                name: draft.name.trim(),
                vicinity: draft.vicinity.trim(),
                website: draft.website.trim(),
                url: draft.url.trim(),
            },
            { onSuccess: onClose },
        )
    const remove = async () => {
        try {
            await deletePlace.mutateAsync()
            onRemoved()
        } catch {
            // the alert below covers it
        }
    }

    return (
        <Drawer open placement="bottom" size="auto" title="Edit place" onClose={onClose}>
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    maxWidth: '480px',
                    margin: '0 auto',
                }}
            >
                {FIELDS.map(({ key, label }) => (
                    <label key={key}>
                        {label}
                        <Input
                            value={draft[key]}
                            onChange={e => setDraft(d => ({ ...d, [key]: e.target.value }))}
                        />
                    </label>
                ))}
                {updatePlace.isError || deletePlace.isError ? (
                    <Alert type="error" title="That didn't work. Try again." />
                ) : null}
                <Button
                    type="primary"
                    block
                    disabled={!draft.name.trim() || deletePlace.isPending}
                    loading={updatePlace.isPending}
                    onClick={save}
                >
                    Save
                </Button>
                <Popconfirm
                    title="Remove this place?"
                    description="It goes away for everyone, along with its visits."
                    okText="Remove"
                    onConfirm={remove}
                >
                    <Button
                        danger
                        block
                        disabled={updatePlace.isPending}
                        loading={deletePlace.isPending}
                    >
                        Remove place
                    </Button>
                </Popconfirm>
            </div>
        </Drawer>
    )
}

export default EditPlace
