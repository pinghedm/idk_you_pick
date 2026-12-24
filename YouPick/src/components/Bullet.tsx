import styled from 'styled-components'
import { Score } from 'theme'

const Circle = styled.span<{ $color: string; $size: number }>`
    flex: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: ${p => p.$size}px;
    height: ${p => p.$size}px;
    border-radius: 50%;
    background: ${p => p.$color};
    color: #fff;
    font-size: ${p => p.$size * 0.55}px;
    font-weight: 700;
    line-height: 1;
`

const Bullet = ({ score, size = 36 }: { score: Score; size?: number }) => (
    <Circle
        $color={score.color}
        $size={size}
        role="img"
        aria-label={score.description}
        title={score.description}
    >
        {score.label}
    </Circle>
)

export default Bullet
