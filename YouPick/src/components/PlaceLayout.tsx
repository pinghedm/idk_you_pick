import styled from 'styled-components'
import Bullet from 'components/Bullet'
import { formatMiles } from 'hooks/useMyLocation'
import { Place, UserPlaceInfo } from 'services/place_service'
import { formatVisitDate } from 'services/visit_service'
import { colors, DESKTOP_QUERY, getScore } from 'theme'

export const LIST_WIDTH = '420px'

export const Page = styled.div`
    position: relative;
    height: 100%;
    display: flex;
    flex-direction: column;
    @media ${DESKTOP_QUERY} {
        display: grid;
        grid-template: auto minmax(0, 1fr) / ${LIST_WIDTH} minmax(0, 1fr);
    }
`

export const Toolbar = styled.div`
    padding: 12px 16px 8px;
    border-bottom: 2px solid ${colors.ink};
    > div {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-top: 8px;
    }
`

export const ListPane = styled.div`
    flex: 1;
    min-height: 0;
    overflow-y: auto;
`

export const MapPane = styled.div`
    position: relative;
    flex: 1;
    min-height: 0;
    @media ${DESKTOP_QUERY} {
        grid-area: 1 / 2 / 3 / 3;
        border-left: 2px solid ${colors.ink};
    }
`

export const DetailPane = styled.div`
    position: absolute;
    inset: 0;
    z-index: 5;
    overflow-y: auto;
    background: #fff;
    @media ${DESKTOP_QUERY} {
        right: auto;
        width: ${LIST_WIDTH};
    }
`

export const Row = styled.button`
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 60px;
    padding: 10px 16px;
    border: 0;
    border-bottom: 1px solid ${colors.line};
    background: #fff;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
    &:focus-visible {
        outline: 3px solid ${colors.been};
        outline-offset: -3px;
    }
    @media (hover: hover) {
        &:hover {
            background: #f3f3f3;
        }
    }
`

export const RowText = styled.span`
    flex: 1;
    min-width: 0;
    strong,
    small {
        display: block;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }
    small {
        color: #595959;
        font-size: 14px;
    }
`

export const Preview = styled.div`
    position: absolute;
    left: 12px;
    right: 12px;
    bottom: 28px;
    max-width: 420px;
    margin: 0 auto;
    border: 2px solid ${colors.ink};
    background: #fff;
    ${Row} {
        border-bottom: 0;
    }
`

export const Legend = styled.div`
    position: absolute;
    top: 8px;
    left: 8px;
    display: flex;
    gap: 12px;
    padding: 6px 10px;
    background: #fff;
    font-size: 14px;
    pointer-events: none;
    span {
        display: flex;
        align-items: center;
        gap: 5px;
    }
    i {
        width: 12px;
        height: 12px;
        border-radius: 50%;
    }
`

export const PlaceRow = ({
    place,
    info,
    miles,
    onClick,
}: {
    place: Place
    info: UserPlaceInfo | null
    miles?: number
    onClick: () => void
}) => {
    const details = [
        miles !== undefined && formatMiles(miles),
        place.last_visited && `Last visit ${formatVisitDate(place.last_visited)}`,
        place.vicinity,
        ...(info?.tags ?? []),
    ]
        .filter(Boolean)
        .join(' • ')
    return (
        <Row type="button" onClick={onClick}>
            <Bullet score={getScore(info)} />
            <RowText>
                <strong>{place.name}</strong>
                {details ? <small>{details}</small> : null}
            </RowText>
        </Row>
    )
}
