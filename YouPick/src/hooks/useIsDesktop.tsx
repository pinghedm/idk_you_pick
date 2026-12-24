import { useEffect, useState } from 'react'
import { DESKTOP_QUERY } from 'theme'

export default function useIsDesktop() {
    const [isDesktop, setIsDesktop] = useState(() => window.matchMedia(DESKTOP_QUERY).matches)
    useEffect(() => {
        const media = window.matchMedia(DESKTOP_QUERY)
        const onChange = () => setIsDesktop(media.matches)
        media.addEventListener('change', onChange)
        return () => media.removeEventListener('change', onChange)
    }, [])
    return isDesktop
}
