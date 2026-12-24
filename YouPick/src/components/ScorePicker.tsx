import styled from 'styled-components'
import { colors } from 'theme'

const Row = styled.div`
    display: flex;
    gap: 8px;
    margin-top: 6px;
`

const Option = styled.button<{ $color: string; $on: boolean }>`
    width: 48px;
    height: 48px;
    border-radius: 50%;
    border: 2px solid ${p => (p.$on ? p.$color : colors.line)};
    background: ${p => (p.$on ? p.$color : '#fff')};
    color: ${p => (p.$on ? '#fff' : colors.ink)};
    font: inherit;
    font-size: 22px;
    font-weight: 700;
    cursor: pointer;
    &:focus-visible {
        outline: 3px solid ${colors.ink};
        outline-offset: 2px;
    }
`

interface ScorePickerProps {
    label: string
    helpText: string
    color: string
    value: number | null
    onChange: (value: number | null) => void
}

const ScorePicker = ({ label, helpText, color, value, onChange }: ScorePickerProps) => (
    <div role="group" aria-label={label}>
        <strong>{label}</strong>
        <div style={{ color: '#595959', fontSize: '14px' }}>{helpText}</div>
        <Row>
            {[1, 2, 3, 4, 5].map(n => (
                <Option
                    key={n}
                    type="button"
                    $color={color}
                    $on={n === value}
                    aria-pressed={n === value}
                    aria-label={`${n} of 5`}
                    onClick={() => onChange(n === value ? null : n)}
                >
                    {n}
                </Option>
            ))}
        </Row>
    </div>
)

export default ScorePicker
