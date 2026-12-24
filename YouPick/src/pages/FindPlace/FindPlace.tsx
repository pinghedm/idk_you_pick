import { useMemo, useState } from 'react'
import { Alert, Button, Segmented, Select, Spin, Tag } from 'antd'
import { EnvironmentOutlined, UnorderedListOutlined } from '@ant-design/icons'
import { useNavigate, useSearchParams } from 'react-router-dom'
import styled from 'styled-components'
import Bullet from 'components/Bullet'
import MapView, { MapPin } from 'components/MapView'
import { ListPane, MapPane, Page, Preview, Row, RowText, Toolbar } from 'components/PlaceLayout'
import NearMeButton from 'components/NearMeButton'
import useIsDesktop from 'hooks/useIsDesktop'
import useMyLocation, { distanceTo, formatMiles } from 'hooks/useMyLocation'
import {
    Place,
    useBackfillLocations,
    useMultipleUserPlaceInfos,
    usePlaces,
    UserPlaceInfo,
} from 'services/place_service'
import { useCurrentUser } from 'services/firebase'
import { useUsers } from 'services/user_service'
import { daysAgo, formatVisitDate } from 'services/visit_service'
import { colors, Score } from 'theme'

export interface FindPlaceProps {}

type SortMode = 'desire' | 'rating' | 'overdue'

// what counts as "not lately"
const OVERDUE_DAYS = 90
const OVERDUE_MIN_RATING = 3

const EMPTY_MESSAGES: Record<SortMode, string> = {
    desire: 'Nobody here has marked a place they want to go. Try Been.',
    rating: 'Nobody here has rated a place yet. Try Want to go.',
    overdue: `Nowhere you like has gone ${OVERDUE_DAYS} days without a visit.`,
}

interface Match {
    place: Place
    infos: UserPlaceInfo[]
    average: number
    scoredBy: number
}

const People = styled.div`
    && {
        overflow-x: auto;
        padding: 3px;
        margin: 5px -3px 0;
    }
    > * {
        flex: none;
    }
`

const MatchCard = styled.article`
    border-bottom: 1px solid ${colors.line};
    ${Row} {
        border-bottom: 0;
    }
`

const Scores = styled.div`
    display: flex;
    flex-wrap: wrap;
    gap: 6px 14px;
    padding: 0 16px 12px 64px;
    font-size: 14px;
    > span {
        display: inline-flex;
        align-items: center;
        gap: 5px;
    }
`

const Extras = styled.details`
    padding: 0 16px 12px 64px;
    font-size: 14px;
    summary {
        padding: 4px 0;
        color: ${colors.been};
        cursor: pointer;
    }
    p {
        margin: 4px 0 8px;
        white-space: pre-wrap;
        overflow-wrap: anywhere;
    }
`

const formatAverage = (n: number) => String(Math.round(n * 10) / 10)

const groupScore = ({ average, scoredBy }: Match, color: string): Score => ({
    label: formatAverage(average),
    color,
    description: `Average ${formatAverage(average)} of 5 from ${scoredBy}`,
})

const FindPlace = (_props: FindPlaceProps) => {
    const authUser = useCurrentUser()
    const navigate = useNavigate()
    const isDesktop = useIsDesktop()

    // kept in the url so coming back from a place doesn't lose who's around
    const [params, setParams] = useSearchParams()
    const selectedUserIds = useMemo(() => params.getAll('with'), [params])
    const sortParam = params.get('sort')
    const sortMode: SortMode =
        sortParam === 'rating' || sortParam === 'overdue' ? sortParam : 'desire'
    const scoreKey = sortMode === 'desire' ? 'desire' : 'rating'
    const tags = useMemo(() => params.getAll('tag'), [params])
    const myLocation = useMyLocation()
    const mapChosen = params.get('view') === 'map'
    const updateParams = (change: (next: URLSearchParams) => void) => {
        const next = new URLSearchParams(params)
        change(next)
        setParams(next, { replace: true })
    }

    const { data: users } = useUsers()
    const { data: places, isError: placesFailed } = usePlaces()
    const { data: infos, isError: infosFailed } = useMultipleUserPlaceInfos(selectedUserIds)
    const [selectedId, setSelectedId] = useState<string | null>(null)

    const hasPeople = selectedUserIds.length > 0
    const showMap = isDesktop || (mapChosen && hasPeople)
    const showList = isDesktop || !showMap
    useBackfillLocations(places, showMap)

    const nameOf = (userId: string) => {
        if (userId === authUser?.uid) {
            return 'You'
        }
        const user = users?.find(u => u.id === userId)
        return user?.name || user?.email || 'Unknown user'
    }

    const allTags = useMemo(
        () => [...new Set((infos ?? []).flatMap(i => i.tags ?? []))].sort(),
        [infos],
    )

    const matches = useMemo(() => {
        const overdueBefore = daysAgo(OVERDUE_DAYS)
        const infosByPlaceId = new Map<string, UserPlaceInfo[]>()
        ;(infos ?? []).forEach(info => {
            infosByPlaceId.set(info.place_id, [...(infosByPlaceId.get(info.place_id) ?? []), info])
        })
        return (places ?? [])
            .flatMap((place): Match[] => {
                const placeInfos = infosByPlaceId.get(place.place_id) ?? []
                // only people who scored it count towards the average
                const scores = placeInfos.flatMap(info => info[scoreKey] || [])
                if (!scores.length || placeInfos.some(info => info.hard_no)) {
                    return []
                }
                if (tags.length && !placeInfos.some(i => i.tags?.some(t => tags.includes(t)))) {
                    return []
                }
                const average = scores.reduce((sum, n) => sum + n, 0) / scores.length
                if (
                    sortMode === 'overdue' &&
                    (average < OVERDUE_MIN_RATING || (place.last_visited ?? '') > overdueBefore)
                ) {
                    return []
                }
                return [
                    {
                        place,
                        infos: placeInfos,
                        average,
                        scoredBy: scores.length,
                    },
                ]
            })
            .sort(
                (a, b) =>
                    (distanceTo(myLocation.location, a.place) ?? Infinity) -
                        (distanceTo(myLocation.location, b.place) ?? Infinity) ||
                    // longest ago first, then the ones with no visits logged
                    (sortMode === 'overdue'
                        ? (a.place.last_visited ?? '9').localeCompare(b.place.last_visited ?? '9')
                        : 0) ||
                    b.average - a.average ||
                    b.scoredBy - a.scoredBy ||
                    a.place.name.localeCompare(b.place.name),
            )
    }, [places, infos, sortMode, scoreKey, tags, myLocation.location])

    const color = scoreKey === 'rating' ? colors.been : colors.interested

    const pins = useMemo(
        () =>
            matches.flatMap((match): MapPin[] => {
                const { place_id, name, lat, lng } = match.place
                return lat !== undefined && lng !== undefined
                    ? [{ id: place_id, name, lat, lng, score: groupScore(match, color) }]
                    : []
            }),
        [matches, color],
    )

    const detailsOf = ({ place }: Match) => {
        const miles = distanceTo(myLocation.location, place)
        return [
            miles !== undefined && formatMiles(miles),
            place.last_visited
                ? `Last visit ${formatVisitDate(place.last_visited)}`
                : sortMode === 'overdue' && 'No visits logged',
            place.vicinity,
        ]
            .filter(Boolean)
            .join(' • ')
    }

    const matchRow = (match: Match) => (
        <Row
            type="button"
            onClick={() =>
                navigate(`/places/${match.place.place_id}`, { state: { fromApp: true } })
            }
        >
            <Bullet score={groupScore(match, color)} />
            <RowText>
                <strong>{match.place.name}</strong>
                <small>{detailsOf(match)}</small>
            </RowText>
        </Row>
    )

    const selectedMatch = matches.find(m => m.place.place_id === selectedId)
    const loaded = !!places && !!infos

    return (
        <Page>
            <Toolbar>
                <strong style={{ fontSize: '22px' }}>Who's around tonight?</strong>
                <People>
                    {(users ?? [])
                        .filter(u => u.id && u.id !== authUser?.uid)
                        .map(u => {
                            const on = selectedUserIds.includes(u.id)
                            return (
                                <Button
                                    key={u.id}
                                    type={on ? 'primary' : 'default'}
                                    aria-pressed={on}
                                    onClick={() =>
                                        updateParams(next => {
                                            next.delete('with')
                                            const ids = on
                                                ? selectedUserIds.filter(id => id !== u.id)
                                                : [...selectedUserIds, u.id]
                                            ids.forEach(id => next.append('with', id))
                                        })
                                    }
                                >
                                    {u.name || u.email}
                                </Button>
                            )
                        })}
                </People>
                <div>
                    <Segmented
                        block
                        style={{ flex: 1 }}
                        value={sortMode}
                        options={[
                            { label: 'Want to go', value: 'desire' },
                            { label: 'Been', value: 'rating' },
                            { label: 'Not lately', value: 'overdue' },
                        ]}
                        onChange={value => updateParams(next => next.set('sort', String(value)))}
                    />
                </div>
                <div>
                    <Select
                        mode="multiple"
                        allowClear
                        maxTagCount="responsive"
                        aria-label="Filter by tag"
                        placeholder="Any tag"
                        style={{ flex: 1 }}
                        value={tags}
                        options={allTags.map(value => ({ value }))}
                        onChange={(chosen: string[]) =>
                            updateParams(next => {
                                next.delete('tag')
                                chosen.forEach(t => next.append('tag', t))
                            })
                        }
                    />
                    <NearMeButton myLocation={myLocation} />
                    {isDesktop ? null : (
                        <Button
                            type="primary"
                            icon={showMap ? <UnorderedListOutlined /> : <EnvironmentOutlined />}
                            disabled={!hasPeople}
                            onClick={() =>
                                updateParams(next => next.set('view', showMap ? 'list' : 'map'))
                            }
                        >
                            {showMap ? 'List' : 'Map'}
                        </Button>
                    )}
                </div>
                {myLocation.status === 'error' ? (
                    <div role="alert">Couldn't get your location.</div>
                ) : null}
            </Toolbar>

            <ListPane style={showList ? undefined : { display: 'none' }}>
                {placesFailed || infosFailed ? (
                    <Alert type="error" title="Couldn't load places. Try refreshing." />
                ) : !hasPeople ? (
                    <div style={{ padding: '16px' }}>Pick who's with you to see places.</div>
                ) : !loaded ? (
                    <Spin style={{ display: 'flex', justifyContent: 'center', padding: '48px' }} />
                ) : matches.length === 0 ? (
                    <div style={{ padding: '16px' }}>
                        {tags.length ? 'Nothing matches those tags.' : EMPTY_MESSAGES[sortMode]}
                    </div>
                ) : (
                    matches.map(match => {
                        const extras = match.infos.filter(i => i.notes || i.tags?.length)
                        return (
                            <MatchCard key={match.place.place_id}>
                                {matchRow(match)}
                                <Scores>
                                    {match.infos
                                        .filter(i => i[scoreKey])
                                        .map(i => (
                                            <span key={i.user_id}>
                                                <Bullet
                                                    size={22}
                                                    score={{
                                                        label: String(i[scoreKey]),
                                                        color,
                                                        description: `${i[scoreKey]} of 5`,
                                                    }}
                                                />
                                                {nameOf(i.user_id)}
                                            </span>
                                        ))}
                                </Scores>
                                {extras.length ? (
                                    <Extras>
                                        <summary>Notes and tags</summary>
                                        {extras.map(i => (
                                            <div key={i.user_id}>
                                                <strong>{nameOf(i.user_id)}</strong>{' '}
                                                {(i.tags ?? []).map(t => (
                                                    <Tag key={t}>{t}</Tag>
                                                ))}
                                                {i.notes ? <p>{i.notes}</p> : null}
                                            </div>
                                        ))}
                                    </Extras>
                                ) : null}
                            </MatchCard>
                        )
                    })
                )}
            </ListPane>

            {showMap ? (
                <MapPane>
                    <MapView
                        pins={pins}
                        selectedId={selectedId}
                        myLocation={myLocation.location}
                        onSelect={setSelectedId}
                    />
                    {selectedMatch ? <Preview>{matchRow(selectedMatch)}</Preview> : null}
                </MapPane>
            ) : null}
        </Page>
    )
}

export default FindPlace
