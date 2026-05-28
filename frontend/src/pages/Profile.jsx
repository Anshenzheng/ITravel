import React, { useState, useEffect, useRef } from 'react'
import { Avatar, Button, Input, Modal, Image, Empty, Tag, Space } from 'antd'
import { EditOutlined, EnvironmentOutlined, CameraOutlined } from '@ant-design/icons'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import WorldMap from '../components/WorldMap'

export default function Profile() {
  const { user, updateUser } = useAuth()
  const [cities, setCities] = useState([])
  const [notes, setNotes] = useState([])
  const [editOpen, setEditOpen] = useState(false)
  const [bio, setBio] = useState('')
  const mapRef = useRef(null)

  const isAdmin = user?.role === 'admin'

  useEffect(() => {
    if (isAdmin) {
      loadAdminNotes()
    } else {
      loadData()
    }
  }, [])

  const loadData = async () => {
    try {
      const [citiesRes, notesRes] = await Promise.all([
        api.get('/cities'),
        api.get('/notes/my'),
      ])
      setCities(citiesRes.data)
      setNotes(notesRes.data.filter((n) => n.status === 'approved'))
    } catch {}
  }

  const loadAdminNotes = async () => {
    try {
      const res = await api.get('/admin/notes/approved')
      setNotes(res.data.slice(0, 10))
    } catch {}
  }

  const handleSaveBio = async () => {
    try {
      await api.put('/auth/me', { bio })
      updateUser({ bio })
      setEditOpen(false)
    } catch {}
  }

  const visitedCities = cities.filter((c) => c.status === 'visited')
  const wantedCities = cities.filter((c) => c.status === 'wanted')
  const photos = notes.filter((n) => n.image).map((n) => n.image)

  return (
    <div className="profile-page">
      {/* Header */}
      <div className="profile-header">
        <Avatar size={80} style={{ backgroundColor: isAdmin ? '#5B9BD5' : '#E8915B', fontSize: 32 }}>
          {user?.username?.charAt(0).toUpperCase()}
        </Avatar>
        <div className="profile-info" style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <h1>{user?.username}</h1>
            {isAdmin && <Tag color="blue">管理员</Tag>}
          </div>
          <div className="bio">{user?.bio || '这个人很懒，什么都没写~'}</div>
          {!isAdmin && (
            <Button
              type="text"
              size="small"
              icon={<EditOutlined />}
              onClick={() => {
                setBio(user?.bio || '')
                setEditOpen(true)
              }}
            >
              编辑简介
            </Button>
          )}
          {!isAdmin && (
            <div className="profile-stats">
              <div className="profile-stat">
                <div className="num">{visitedCities.length}</div>
                <div className="label">到过</div>
              </div>
              <div className="profile-stat">
                <div className="num" style={{ color: '#5B9BD5' }}>{wantedCities.length}</div>
                <div className="label">想去</div>
              </div>
              <div className="profile-stat">
                <div className="num" style={{ color: '#5CB8A5' }}>{notes.length}</div>
                <div className="label">游记</div>
              </div>
            </div>
          )}
        </div>
      </div>

      {!isAdmin && (
        <>
          {/* Mini Map */}
          {cities.length > 0 && (
            <div className="profile-section">
              <h3>
                <EnvironmentOutlined /> 足迹地图
              </h3>
              <WorldMap ref={mapRef} cities={cities} />
            </div>
          )}

          {/* Photo Wall */}
          {photos.length > 0 && (
            <div className="profile-section">
              <h3>
                <CameraOutlined /> 旅途照片
              </h3>
              <Image.PreviewGroup>
                <div className="photo-wall">
                  {photos.map((src, i) => (
                    <div key={i} className="photo-wall-item">
                      <Image src={src} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    </div>
                  ))}
                </div>
              </Image.PreviewGroup>
            </div>
          )}

          {/* My Notes */}
          {notes.length > 0 && (
            <div className="profile-section">
              <h3>我的游记</h3>
              <div className="notes-grid">
                {notes.map((note) => (
                  <div key={note.id} className="note-card" onClick={() => window.open(`/notes/${note.id}`, '_blank')}>
                    {note.image ? (
                      <img src={note.image} alt="" className="note-card-image" />
                    ) : (
                      <div className="note-card-image-placeholder">
                        <CameraOutlined />
                      </div>
                    )}
                    <div className="note-card-body">
                      <span className="note-card-city">{note.city_name}</span>
                      <div className="note-card-title">{note.title}</div>
                      <div className="note-card-footer">
                        <span>❤️ {note.like_count} · 💬 {note.comment_count}</span>
                        <Tag color={note.status === 'approved' ? 'green' : 'orange'} style={{ fontSize: 11 }}>
                          {note.status === 'approved' ? '已发布' : '审核中'}
                        </Tag>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {cities.length === 0 && notes.length === 0 && (
            <div className="empty-state">
              <EnvironmentOutlined style={{ fontSize: 64, opacity: 0.2 }} />
              <h3>还没有任何足迹</h3>
              <p>去地图上标记你去过的城市吧！</p>
            </div>
          )}
        </>
      )}

      {/* Admin view: show recently approved notes */}
      {isAdmin && (
        <div className="profile-section">
          <h3>最近通过的游记</h3>
          {notes.length === 0 ? (
            <Empty description="暂无已通过的游记" />
          ) : (
            <Space direction="vertical" style={{ width: '100%' }}>
              {notes.map((n) => (
                <div key={n.id} style={{ padding: '12px 0', borderBottom: '1px solid #EDE5DC' }}>
                  <div style={{ fontWeight: 600 }}>{n.title}</div>
                  <div style={{ fontSize: 13, color: '#9B8E82' }}>
                    {n.username} · {n.city_name}
                  </div>
                </div>
              ))}
            </Space>
          )}
        </div>
      )}

      {/* Edit Bio Modal */}
      <Modal
        title="编辑简介"
        open={editOpen}
        onOk={handleSaveBio}
        onCancel={() => setEditOpen(false)}
        okText="保存"
        cancelText="取消"
      >
        <Input.TextArea rows={4} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={200} showCount placeholder="介绍一下自己吧..." />
      </Modal>
    </div>
  )
}
