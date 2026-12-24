import type { ThemeConfig } from 'antd'
import type { UserPlaceInfo } from 'services/place_service'

export const colors = {
    been: '#0039a6',
    interested: '#ff6319',
    none: '#a7a9ac',
    ink: '#111111',
    line: '#d9d9d9',
}

export const DESKTOP_QUERY = '(min-width: 900px)'

export const antdTheme: ThemeConfig = {
    token: {
        colorPrimary: colors.been,
        colorInfo: colors.been,
        colorLink: colors.been,
        colorTextBase: colors.ink,
        fontFamily: "'Helvetica Neue', Helvetica, Arial, sans-serif",
        fontSize: 16, // anything smaller makes iOS zoom in on focused inputs
        controlHeight: 44,
        borderRadius: 4,
    },
}

export interface Score {
    label: string
    color: string
    description: string
}

// A rating wins over interest, since it means we've actually been
export const getScore = (info?: UserPlaceInfo | null): Score => {
    if (info?.hard_no) {
        return { label: '×', color: colors.ink, description: 'Hard no' }
    }
    if (info?.rating) {
        return {
            label: String(info.rating),
            color: colors.been,
            description: `Rated ${info.rating} of 5`,
        }
    }
    if (info?.desire) {
        return {
            label: String(info.desire),
            color: colors.interested,
            description: `Interest ${info.desire} of 5`,
        }
    }
    return { label: '', color: colors.none, description: 'No score yet' }
}
