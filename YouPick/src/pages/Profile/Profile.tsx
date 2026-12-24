import { useState } from 'react'
import { useCurrentUserDetails, useUpdateCurrentUser } from 'services/user_service'
import { logout } from 'services/firebase'
import { Input, Button, Spin } from 'antd'
import { CheckOutlined } from '@ant-design/icons'
export interface ProfileProps {}

const Profile = (_props: ProfileProps) => {
    const { data: currentUser, status } = useCurrentUserDetails()
    const updateUserMutation = useUpdateCurrentUser()

    const [editedName, setEditedName] = useState<string>()
    const newName = editedName ?? currentUser?.name ?? ''
    if (status !== 'success') {
        return <Spin />
    }
    return (
        <div style={{ width: '100%', height: '100%', padding: '15px' }}>
            <div
                style={{
                    display: 'flex',
                    flexDirection: 'row',
                    gap: '5px',
                    alignItems: 'center',
                    maxWidth: '350px',
                }}
            >
                <Input
                    placeholder="Name"
                    onChange={e => {
                        setEditedName(e.target.value)
                    }}
                    value={newName}
                    onPressEnter={() => {
                        if (newName && newName !== currentUser?.name) {
                            updateUserMutation.mutate({ name: newName.trim() })
                        }
                    }}
                />
                <Button
                    icon={<CheckOutlined />}
                    onClick={() => {
                        if (newName && newName !== currentUser?.name) {
                            updateUserMutation.mutate({ name: newName.trim() })
                        }
                    }}
                    disabled={!newName || newName === currentUser?.name}
                />
            </div>
            <Button
                style={{ marginTop: '32px' }}
                onClick={async () => {
                    await logout()
                    window.location.reload()
                }}
            >
                Logout
            </Button>
        </div>
    )
}

export default Profile
