import React from 'react'
import { Routes, Route, Navigate, Link, useNavigate, useLocation } from 'react-router-dom'
import { Button, Dropdown, Avatar, message } from 'antd'
import {
  GlobalOutlined,
  FileTextOutlined,
  UserOutlined,
  ShareAltOutlined,
  AuditOutlined,
  LogoutOutlined,
  LoginOutlined,
} from '@ant-design/icons'
import { useAuth } from './context/AuthContext'
import Login from './pages/Login'
import Register from './pages/Register'
import MapPage from './pages/MapPage'
import Notes from './pages/Notes'
import NoteDetail from './pages/NoteDetail'
import Profile from './pages/Profile'
import AdminReview from './pages/AdminReview'
import SharePage from './pages/SharePage'

function AppLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  const handleLogout = () => {
    logout()
    message.success('已退出登录')
    navigate('/login')
  }

  const isActive = (path) => location.pathname === path || location.pathname.startsWith(path + '/')

  const userMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: '个人主页', onClick: () => navigate('/profile') },
    { key: 'share', icon: <ShareAltOutlined />, label: '分享足迹', onClick: () => navigate('/share') },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout, danger: true },
  ]

  const adminMenuItems = [
    { key: 'profile', icon: <UserOutlined />, label: '个人主页', onClick: () => navigate('/profile') },
    { type: 'divider' },
    { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', onClick: handleLogout, danger: true },
  ]

  const isAdmin = user?.role === 'admin'

  return (
    <div className="app-layout">
      <header className="app-header">
        <Link to="/" className="app-logo">
          <GlobalOutlined style={{ fontSize: 24 }} />
          <span>足记</span>
        </Link>

        <nav className="app-nav">
          {!isAdmin && (
            <>
              <Button
                type="text"
                className={isActive('/map') ? 'ant-btn-active' : ''}
                icon={<GlobalOutlined />}
                onClick={() => navigate('/map')}
              >
                足迹地图
              </Button>
              <Button
                type="text"
                className={isActive('/notes') ? 'ant-btn-active' : ''}
                icon={<FileTextOutlined />}
                onClick={() => navigate('/notes')}
              >
                游记广场
              </Button>
            </>
          )}
          {isAdmin && (
            <Button
              type="text"
              className={isActive('/admin') ? 'ant-btn-active' : ''}
              icon={<AuditOutlined />}
              onClick={() => navigate('/admin')}
            >
              内容审核
            </Button>
          )}
        </nav>

        <div className="app-user-area">
          {user ? (
            <Dropdown menu={{ items: isAdmin ? adminMenuItems : userMenuItems }} placement="bottomRight">
              <Avatar
                style={{ backgroundColor: isAdmin ? '#5B9BD5' : '#E8915B', cursor: 'pointer' }}
                size={36}
              >
                {user.username?.charAt(0).toUpperCase()}
              </Avatar>
            </Dropdown>
          ) : (
            <Button type="primary" icon={<LoginOutlined />} onClick={() => navigate('/login')}>
              登录
            </Button>
          )}
        </div>
      </header>

      <main className="app-content fade-in">
        <Routes>
          <Route path="/" element={isAdmin ? <Navigate to="/admin" /> : <Navigate to="/map" />} />
          <Route path="/map" element={<MapPage />} />
          <Route path="/notes" element={<Notes />} />
          <Route path="/notes/:id" element={<NoteDetail />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/admin" element={<AdminReview />} />
          <Route path="/share" element={<SharePage />} />
        </Routes>
      </main>
    </div>
  )
}

export default function App() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <div style={{ fontSize: 24, color: '#E8915B', fontFamily: 'Noto Serif SC, serif' }}>足记</div>
      </div>
    )
  }

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      <Route path="/register" element={user ? <Navigate to="/" /> : <Register />} />
      <Route path="/*" element={user ? <AppLayout /> : <Navigate to="/login" />} />
    </Routes>
  )
}
