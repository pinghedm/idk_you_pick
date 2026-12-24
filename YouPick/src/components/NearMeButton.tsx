import { Button } from 'antd'
import { AimOutlined } from '@ant-design/icons'
import { MyLocation } from 'hooks/useMyLocation'

const NearMeButton = ({ myLocation }: { myLocation: MyLocation }) =>
    myLocation.available ? (
        <Button
            type={myLocation.location ? 'primary' : 'default'}
            icon={<AimOutlined />}
            aria-label="Sort by distance from me"
            aria-pressed={!!myLocation.location}
            title="Near me"
            loading={myLocation.status === 'loading'}
            danger={myLocation.status === 'error'}
            onClick={myLocation.toggle}
        />
    ) : null

export default NearMeButton
