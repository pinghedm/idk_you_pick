import { ConfigProvider, Spin } from 'antd'
import { CompassOutlined, UnorderedListOutlined, UserOutlined } from '@ant-design/icons'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter as Router, Route, Routes, Navigate, NavLink } from 'react-router-dom'
import styled from 'styled-components'
import Places from 'pages/Places/Places.lazy'
import Profile from 'pages/Profile/Profile.lazy'
import Login from 'pages/Login/Login.lazy'
import FindPlace from 'pages/FindPlace/FindPlace.lazy'
import { useCurrentUser } from 'services/firebase'
import { antdTheme, DESKTOP_QUERY } from 'theme'

const Shell = styled.div`
    height: 100%;
    display: flex;
    flex-direction: column;
`

const Main = styled.main`
    flex: 1;
    min-height: 0;
    overflow-y: auto;
`

const Tabs = styled.nav`
    display: flex;
    background: #000;
    padding-bottom: env(safe-area-inset-bottom);

    a {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 2px;
        padding: 8px 4px;
        border-top: 3px solid transparent;
        color: #c4c4c4;
        font-size: 13px;
        font-weight: 700;
        text-decoration: none;
    }
    a .anticon {
        font-size: 20px;
    }
    a.active {
        color: #fff;
        border-top-color: #fff;
    }

    @media ${DESKTOP_QUERY} {
        order: -1;
        a {
            flex: none;
            flex-direction: row;
            gap: 8px;
            padding: 12px 20px;
            font-size: 16px;
        }
    }
`

const ActualApp = () => {
    const authUser = useCurrentUser()
    if (authUser === undefined) {
        return <Spin style={{ display: 'flex', justifyContent: 'center', paddingTop: '40vh' }} />
    }
    if (authUser === null) {
        return <Login />
    }

    return (
        <Shell>
            <Main>
                <Routes>
                    <Route path="/" element={<Navigate to="/places" replace />} />
                    <Route path="places/:placeId?" element={<Places />} />
                    <Route path="profile" element={<Profile />} />
                    <Route path="pick" element={<FindPlace />} />
                </Routes>
            </Main>
            <Tabs>
                <NavLink to="/places">
                    <UnorderedListOutlined />
                    Places
                </NavLink>
                <NavLink to="/pick">
                    <CompassOutlined />
                    Tonight
                </NavLink>
                <NavLink to="/profile">
                    <UserOutlined />
                    Profile
                </NavLink>
            </Tabs>
        </Shell>
    )
}

const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 1000 } },
})

const App = () => (
    <ConfigProvider theme={antdTheme}>
        <Router basename={import.meta.env.BASE_URL || undefined}>
            <QueryClientProvider client={queryClient}>
                <ActualApp />
            </QueryClientProvider>
        </Router>
    </ConfigProvider>
)

export default App
