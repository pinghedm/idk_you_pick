import { useMemo, useState } from 'react'
import { Alert, Badge, Button, Checkbox, Drawer, Input, Select, Spin } from 'antd'
import {
    EnvironmentOutlined,
    FilterOutlined,
    PlusOutlined,
    UnorderedListOutlined,
} from '@ant-design/icons'
import { useLocation, useNavigate, useParams } from 'react-router-dom'
import MapView, { MapPin } from 'components/MapView'
import NearMeButton from 'components/NearMeButton'
import {
    DetailPane,
    Legend,
    ListPane,
    MapPane,
    Page,
    PlaceRow,
    Preview,
    Row,
    RowText,
    Toolbar,
} from 'components/PlaceLayout'
import useDebounce from 'hooks/useDebounce'
import useIsDesktop from 'hooks/useIsDesktop'
import useMyLocation, { distanceTo } from 'hooks/useMyLocation'
import { useAutocompleteSuggestions } from 'services/map_service'
import { useBackfillLocations, useMyUserPlaceInfos, usePlaces } from 'services/place_service'
import { colors, getScore } from 'theme'
import AddPlace, { NewPlace } from './AddPlace'
import PlaceDetail from './PlaceDetail'

export interface PlacesProps {}

const TOGGLE_FILTERS = [
    { key: 'hideRated', label: 'Hide places I have been' },
    { key: 'hideDesired', label: 'Hide places I want to go' },
    { key: 'hideHardNo', label: 'Hide my hard nos' },
] as const

const Places = (_props: PlacesProps) => {
    const { placeId } = useParams()
    const navigate = useNavigate()
    const location = useLocation()
    const isDesktop = useIsDesktop()
    const myLocation = useMyLocation()

    const { data: allPlaces, isError: placesFailed } = usePlaces()
    const { data: infos, isError: infosFailed } = useMyUserPlaceInfos()
    const infoByPlaceId = useMemo(() => new Map((infos ?? []).map(i => [i.place_id, i])), [infos])
    const allTags = useMemo(
        () => [...new Set((infos ?? []).flatMap(i => i.tags ?? []))].sort(),
        [infos],
    )

    const [query, setQuery] = useState('')
    const [filters, setFilters] = useState({
        hideRated: false,
        hideDesired: false,
        hideHardNo: true,
        tags: [] as string[],
    })
    const [filtersOpen, setFiltersOpen] = useState(false)
    const [view, setView] = useState<'list' | 'map'>('list')
    const [mapOpened, setMapOpened] = useState(false)
    const [selectedId, setSelectedId] = useState<string | null>(null)
    const [newPlace, setNewPlace] = useState<NewPlace | null>(null)
    const [googleQuery, setGoogleQuery] = useState<string | null>(null)

    const searchText = query.trim()
    const matches = useMemo(
        () =>
            (allPlaces ?? [])
                .filter(p => p.name.toLowerCase().includes(searchText.toLowerCase()))
                .sort(
                    (a, b) =>
                        (distanceTo(myLocation.location, a) ?? Infinity) -
                            (distanceTo(myLocation.location, b) ?? Infinity) ||
                        a.name.localeCompare(b.name),
                ),
        [allPlaces, searchText, myLocation.location],
    )
    const visible = useMemo(
        () =>
            matches.filter(p => {
                const info = infoByPlaceId.get(p.place_id)
                return !(
                    (filters.hideHardNo && info?.hard_no) ||
                    (filters.hideRated && info?.rating) ||
                    (filters.hideDesired && info?.desire) ||
                    (filters.tags.length && !filters.tags.some(t => info?.tags?.includes(t)))
                )
            }),
        [matches, infoByPlaceId, filters],
    )
    const pins = useMemo(
        () =>
            visible.flatMap((p): MapPin[] =>
                p.lat !== undefined && p.lng !== undefined
                    ? [
                          {
                              id: p.place_id,
                              name: p.name,
                              lat: p.lat,
                              lng: p.lng,
                              score: getScore(infoByPlaceId.get(p.place_id)),
                          },
                      ]
                    : [],
            ),
        [visible, infoByPlaceId],
    )

    const loaded = !!allPlaces && !!infos
    const noMatches = loaded && searchText.length > 0 && matches.length === 0
    const debouncedSearchText = useDebounce(searchText, 300)
    const searchGoogle =
        debouncedSearchText.length > 0 &&
        debouncedSearchText === searchText &&
        (noMatches || googleQuery === searchText)
    const {
        data: suggestions,
        isError: suggestionsFailed,
        isFetching: suggestionsLoading,
    } = useAutocompleteSuggestions(debouncedSearchText, searchGoogle)

    // the google results live in the list, so show it when there's nothing to map
    const showMap = isDesktop || (view === 'map' && !noMatches)
    const showList = isDesktop || !showMap
    useBackfillLocations(allPlaces, mapOpened || isDesktop)

    const openPlace = (id: string) => navigate(`/places/${id}`, { state: { fromApp: true } })
    const closePlace = () => (location.state?.fromApp ? navigate(-1) : navigate('/places'))

    const detailPlace = allPlaces?.find(p => p.place_id === placeId)
    const selectedPlace = visible.find(p => p.place_id === selectedId)
    const filterCount =
        TOGGLE_FILTERS.filter(({ key }) => filters[key]).length + (filters.tags.length ? 1 : 0)
    const hiddenCount = matches.length - visible.length
    const unmappedCount = visible.length - pins.length

    return (
        <Page>
            <Toolbar>
                <Input.Search
                    aria-label="Search places"
                    placeholder="Search or add a place"
                    allowClear
                    value={query}
                    onChange={e => setQuery(e.target.value)}
                />
                <div>
                    <span style={{ flex: 1, fontSize: '14px' }}>
                        {loaded ? `${visible.length} places` : ''}
                        {hiddenCount ? `, ${hiddenCount} hidden` : ''}
                    </span>
                    <NearMeButton myLocation={myLocation} />
                    <Button icon={<FilterOutlined />} onClick={() => setFiltersOpen(true)}>
                        Filters
                        <Badge count={filterCount} color={colors.ink} />
                    </Button>
                    {isDesktop ? null : (
                        <Button
                            type="primary"
                            icon={showMap ? <UnorderedListOutlined /> : <EnvironmentOutlined />}
                            disabled={noMatches}
                            onClick={() => {
                                setMapOpened(true)
                                setView(showMap ? 'list' : 'map')
                            }}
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
                    <Alert type="error" title="Couldn't load your places. Try refreshing." />
                ) : !loaded ? (
                    <Spin style={{ display: 'flex', justifyContent: 'center', padding: '48px' }} />
                ) : null}
                {loaded
                    ? visible.map(p => (
                          <PlaceRow
                              key={p.place_id}
                              place={p}
                              info={infoByPlaceId.get(p.place_id) ?? null}
                              miles={distanceTo(myLocation.location, p)}
                              onClick={() => openPlace(p.place_id)}
                          />
                      ))
                    : null}
                {loaded && searchText ? (
                    <>
                        {searchGoogle ? (
                            <>
                                <div style={{ padding: '16px 16px 6px', fontWeight: 700 }}>
                                    Add from Google
                                </div>
                                {suggestionsLoading ? <Spin style={{ padding: '16px' }} /> : null}
                                {suggestionsFailed ? (
                                    <div style={{ padding: '0 16px 12px' }}>
                                        Google search isn't working right now.
                                    </div>
                                ) : null}
                                {suggestions && !suggestions.predictions.length ? (
                                    <div style={{ padding: '0 16px 12px' }}>Nothing found.</div>
                                ) : null}
                                {(suggestions?.predictions ?? []).map(s => (
                                    <Row
                                        key={s.place_id}
                                        type="button"
                                        onClick={() =>
                                            allPlaces?.some(p => p.place_id === s.place_id)
                                                ? openPlace(s.place_id)
                                                : setNewPlace({
                                                      kind: 'google',
                                                      placeId: s.place_id,
                                                  })
                                        }
                                    >
                                        <PlusOutlined />
                                        <RowText>{s.description}</RowText>
                                    </Row>
                                ))}
                            </>
                        ) : noMatches ? null : (
                            <Row type="button" onClick={() => setGoogleQuery(searchText)}>
                                <PlusOutlined />
                                <RowText>Search Google for "{searchText}"</RowText>
                            </Row>
                        )}
                        <Row
                            type="button"
                            onClick={() => setNewPlace({ kind: 'manual', name: searchText })}
                        >
                            <PlusOutlined />
                            <RowText>Add "{searchText}" by hand</RowText>
                        </Row>
                    </>
                ) : null}
            </ListPane>

            {mapOpened || isDesktop ? (
                <MapPane style={showMap ? undefined : { display: 'none' }}>
                    <MapView
                        pins={pins}
                        selectedId={selectedId}
                        myLocation={myLocation.location}
                        onSelect={setSelectedId}
                    />
                    <Legend>
                        <span>
                            <i style={{ background: colors.been }} /> Been
                        </span>
                        <span>
                            <i style={{ background: colors.interested }} /> Want to go
                        </span>
                        {unmappedCount ? <span>{unmappedCount} not on map</span> : null}
                    </Legend>
                    {selectedPlace ? (
                        <Preview>
                            <PlaceRow
                                place={selectedPlace}
                                info={infoByPlaceId.get(selectedPlace.place_id) ?? null}
                                miles={distanceTo(myLocation.location, selectedPlace)}
                                onClick={() => openPlace(selectedPlace.place_id)}
                            />
                        </Preview>
                    ) : null}
                </MapPane>
            ) : null}

            {placeId && loaded ? (
                <DetailPane key={placeId}>
                    {detailPlace ? (
                        <PlaceDetail
                            place={detailPlace}
                            info={infoByPlaceId.get(placeId) ?? null}
                            allTags={allTags}
                            onBack={closePlace}
                        />
                    ) : (
                        <div style={{ padding: '16px' }}>
                            <p>That place isn't on the list.</p>
                            <Button onClick={closePlace}>Back to places</Button>
                        </div>
                    )}
                </DetailPane>
            ) : null}

            <Drawer
                open={filtersOpen}
                onClose={() => setFiltersOpen(false)}
                placement="bottom"
                size="auto"
                title="Filters"
            >
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {TOGGLE_FILTERS.map(({ key, label }) => (
                        <Checkbox
                            key={key}
                            checked={filters[key]}
                            onChange={e => setFilters(f => ({ ...f, [key]: e.target.checked }))}
                        >
                            {label}
                        </Checkbox>
                    ))}
                    <Select
                        mode="multiple"
                        allowClear
                        aria-label="Filter by tag"
                        placeholder="Only show these tags"
                        value={filters.tags}
                        options={allTags.map(value => ({ value }))}
                        onChange={tags => setFilters(f => ({ ...f, tags }))}
                    />
                    <Button type="primary" onClick={() => setFiltersOpen(false)}>
                        Show {visible.length} places
                    </Button>
                </div>
            </Drawer>

            {newPlace ? (
                <AddPlace
                    newPlace={newPlace}
                    onClose={() => setNewPlace(null)}
                    onAdded={id => {
                        setNewPlace(null)
                        setQuery('')
                        openPlace(id)
                    }}
                />
            ) : null}
        </Page>
    )
}

export default Places
