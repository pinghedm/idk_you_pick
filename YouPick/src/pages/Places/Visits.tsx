import { useState } from 'react'
import { Alert, Button, Drawer, Input, Popconfirm, Spin } from 'antd'
import { PlusOutlined } from '@ant-design/icons'
import styled from 'styled-components'
import Bullet from 'components/Bullet'
import ScorePicker from 'components/ScorePicker'
import { useCurrentUser } from 'services/firebase'
import { User } from 'services/user_service'
import {
    formatVisitDate,
    newVisitId,
    today,
    useDeleteVisit,
    useSaveVisit,
    useVisits,
    VisitDraft,
} from 'services/visit_service'
import { colors } from 'theme'

const Entry = styled.li`
    display: flex;
    gap: 12px;
    padding: 12px 0;
    border-top: 1px solid ${colors.line};
    p {
        margin: 4px 0 0;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
    }
`

const Form = styled.div`
    display: flex;
    flex-direction: column;
    gap: 16px;
    max-width: 480px;
    margin: 0 auto;
`

const VisitForm = ({
    placeId,
    initial,
    isNew,
    onClose,
}: {
    placeId: string
    initial: VisitDraft
    isNew: boolean
    onClose: () => void
}) => {
    const [draft, setDraft] = useState(initial)
    const saveVisit = useSaveVisit(placeId)
    const deleteVisit = useDeleteVisit(placeId)
    const patch = (changes: Partial<VisitDraft>) => setDraft(d => ({ ...d, ...changes }))

    return (
        <Drawer
            open
            placement="bottom"
            height="auto"
            title={isNew ? 'Log a visit' : 'Edit visit'}
            onClose={onClose}
        >
            <Form>
                <label>
                    <strong>Date</strong>
                    <Input
                        type="date"
                        value={draft.date}
                        onChange={e => patch({ date: e.target.value })}
                    />
                </label>
                <ScorePicker
                    label="Rating"
                    helpText="How was it this time?"
                    color={colors.been}
                    value={draft.rating}
                    onChange={rating => patch({ rating })}
                />
                <label>
                    <strong>What you ordered</strong>
                    <Input.TextArea
                        autoSize
                        value={draft.ordered}
                        onChange={e => patch({ ordered: e.target.value })}
                    />
                </label>
                <label>
                    <strong>Note</strong>
                    <Input.TextArea
                        autoSize={{ minRows: 2 }}
                        value={draft.note}
                        onChange={e => patch({ note: e.target.value })}
                    />
                </label>
                {saveVisit.isError || deleteVisit.isError ? (
                    <Alert type="error" message="That didn't work. Try again." />
                ) : null}
                <Button
                    type="primary"
                    block
                    disabled={!draft.date || deleteVisit.isLoading}
                    loading={saveVisit.isLoading}
                    onClick={() =>
                        saveVisit.mutate(
                            { ...draft, ordered: draft.ordered.trim(), note: draft.note.trim() },
                            { onSuccess: onClose },
                        )
                    }
                >
                    Save visit
                </Button>
                {isNew ? null : (
                    <Popconfirm
                        title="Delete this visit?"
                        okText="Delete"
                        onConfirm={() => deleteVisit.mutate(draft.id, { onSuccess: onClose })}
                    >
                        <Button
                            danger
                            block
                            disabled={saveVisit.isLoading}
                            loading={deleteVisit.isLoading}
                        >
                            Delete visit
                        </Button>
                    </Popconfirm>
                )}
            </Form>
        </Drawer>
    )
}

const Visits = ({ placeId, users }: { placeId: string; users: User[] }) => {
    const authUser = useCurrentUser()
    const { data: visits, isError } = useVisits(placeId)
    const [editing, setEditing] = useState<{ draft: VisitDraft; isNew: boolean } | null>(null)

    return (
        <section>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <strong style={{ flex: 1 }}>Visits</strong>
                <Button
                    type="primary"
                    icon={<PlusOutlined />}
                    onClick={() =>
                        setEditing({
                            isNew: true,
                            draft: {
                                id: newVisitId(placeId),
                                date: today(),
                                rating: null,
                                ordered: '',
                                note: '',
                            },
                        })
                    }
                >
                    Log a visit
                </Button>
            </div>
            {isError ? (
                <Alert
                    type="error"
                    message="Couldn't load visits. Try refreshing."
                    style={{ marginTop: '12px' }}
                />
            ) : !visits ? (
                <Spin style={{ padding: '16px' }} />
            ) : visits.length === 0 ? (
                <div style={{ marginTop: '8px', color: '#595959' }}>No visits logged yet.</div>
            ) : (
                <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0 }}>
                    {visits.map(({ user_id, ...draft }) => {
                        const user = users.find(u => u.id === user_id)
                        return (
                            <Entry key={draft.id}>
                                {draft.rating ? (
                                    <Bullet
                                        size={32}
                                        score={{
                                            label: String(draft.rating),
                                            color: colors.been,
                                            description: `Rated ${draft.rating} of 5`,
                                        }}
                                    />
                                ) : (
                                    <span style={{ width: '32px', flex: 'none' }} />
                                )}
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <strong>{formatVisitDate(draft.date)}</strong>{' '}
                                    {user?.name || user?.email || 'Unknown user'}
                                    {draft.ordered ? <p>Ordered: {draft.ordered}</p> : null}
                                    {draft.note ? <p>{draft.note}</p> : null}
                                </div>
                                {user_id === authUser?.uid ? (
                                    <Button
                                        type="text"
                                        onClick={() => setEditing({ draft, isNew: false })}
                                    >
                                        Edit
                                    </Button>
                                ) : null}
                            </Entry>
                        )
                    })}
                </ul>
            )}
            {editing ? (
                <VisitForm
                    placeId={placeId}
                    initial={editing.draft}
                    isNew={editing.isNew}
                    onClose={() => setEditing(null)}
                />
            ) : null}
        </section>
    )
}

export default Visits
