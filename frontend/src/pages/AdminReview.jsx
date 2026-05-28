import React, { useState, useEffect } from 'react'
import { Button, Tag, message, Tabs, Empty, Popconfirm, Spin } from 'antd'
import {
  CheckOutlined,
  CloseOutlined,
  EyeOutlined,
  AuditOutlined,
  DeleteOutlined,
} from '@ant-design/icons'
import api from '../api'
import dayjs from 'dayjs'

export default function AdminReview() {
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, total_users: 0 })
  const [pending, setPending] = useState([])
  const [approved, setApproved] = useState([])
  const [rejected, setRejected] = useState([])
  const [loading, setLoading] = useState(true)
  const [previewNote, setPreviewNote] = useState(null)

  useEffect(() => {
    loadAll()
  }, [])

  const loadAll = async () => {
    setLoading(true)
    try {
      const [statsRes, pendingRes, approvedRes, rejectedRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/notes/pending'),
        api.get('/admin/notes/approved'),
        api.get('/admin/notes/rejected'),
      ])
      setStats(statsRes.data)
      setPending(pendingRes.data)
      setApproved(approvedRes.data)
      setRejected(rejectedRes.data)
    } catch (err) {
      message.error('加载数据失败')
    }
    setLoading(false)
  }

  const handleApprove = async (noteId) => {
    try {
      await api.post(`/admin/notes/${noteId}/approve`)
      message.success('已通过')
      loadAll()
    } catch {}
  }

  const handleReject = async (noteId) => {
    try {
      await api.post(`/admin/notes/${noteId}/reject`)
      message.success('已拒绝')
      loadAll()
    } catch {}
  }

  const handleDelete = async (noteId) => {
    try {
      await api.delete(`/admin/notes/${noteId}`)
      message.success('已删除')
      loadAll()
    } catch {}
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    )
  }

  const renderNoteCard = (note, showActions = true) => (
    <div key={note.id} className="admin-note-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div className="title">{note.title}</div>
          <div className="meta">
            作者: {note.username} · 城市: {note.city_name} · {dayjs(note.created_at).format('YYYY-MM-DD HH:mm')}
          </div>
        </div>
        <Button type="text" icon={<EyeOutlined />} onClick={() => setPreviewNote(note)}>
          查看
        </Button>
      </div>
      <div className="content">{note.content}</div>
      {note.image && (
        <img
          src={note.image}
          alt=""
          style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8, marginBottom: 12 }}
        />
      )}
      {showActions && (
        <div className="actions">
          <Button type="primary" icon={<CheckOutlined />} onClick={() => handleApprove(note.id)}>
            通过
          </Button>
          <Button icon={<CloseOutlined />} onClick={() => handleReject(note.id)}>
            拒绝
          </Button>
          <Popconfirm title="确定删除该游记？" onConfirm={() => handleDelete(note.id)}>
            <Button danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </div>
      )}
    </div>
  )

  const tabItems = [
    {
      key: 'pending',
      label: (
        <span>
          待审核 <Tag color="orange">{stats.pending}</Tag>
        </span>
      ),
      children:
        pending.length === 0 ? (
          <Empty description="暂无待审核内容" />
        ) : (
          pending.map((n) => renderNoteCard(n))
        ),
    },
    {
      key: 'approved',
      label: (
        <span>
          已通过 <Tag color="green">{stats.approved}</Tag>
        </span>
      ),
      children:
        approved.length === 0 ? (
          <Empty description="暂无已通过内容" />
        ) : (
          approved.map((n) => renderNoteCard(n, false))
        ),
    },
    {
      key: 'rejected',
      label: (
        <span>
          已拒绝 <Tag color="red">{stats.rejected}</Tag>
        </span>
      ),
      children:
        rejected.length === 0 ? (
          <Empty description="暂无已拒绝内容" />
        ) : (
          rejected.map((n) => renderNoteCard(n, false))
        ),
    },
  ]

  return (
    <div className="admin-page">
      <div className="admin-header">
        <h1>
          <AuditOutlined /> 内容审核
        </h1>
      </div>

      <div className="admin-stats">
        <div className="admin-stat-card">
          <div className="num" style={{ color: '#F0B27A' }}>
            {stats.pending}
          </div>
          <div className="label">待审核</div>
        </div>
        <div className="admin-stat-card">
          <div className="num" style={{ color: '#5CB8A5' }}>
            {stats.approved}
          </div>
          <div className="label">已通过</div>
        </div>
        <div className="admin-stat-card">
          <div className="num" style={{ color: '#E87461' }}>
            {stats.rejected}
          </div>
          <div className="label">已拒绝</div>
        </div>
        <div className="admin-stat-card">
          <div className="num" style={{ color: '#5B9BD5' }}>
            {stats.total_users}
          </div>
          <div className="label">注册用户</div>
        </div>
      </div>

      <div className="warmcard">
        <Tabs items={tabItems} defaultActiveKey="pending" />
      </div>

      {/* Preview Modal */}
      {previewNote && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
          }}
          onClick={() => setPreviewNote(null)}
        >
          <div
            style={{
              background: 'white',
              borderRadius: 16,
              padding: 32,
              maxWidth: 600,
              width: '90%',
              maxHeight: '80vh',
              overflow: 'auto',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h2>{previewNote.title}</h2>
            <div style={{ color: '#9B8E82', marginBottom: 16 }}>
              {previewNote.username} · {previewNote.city_name}
            </div>
            {previewNote.image && (
              <img
                src={previewNote.image}
                alt=""
                style={{ width: '100%', borderRadius: 8, marginBottom: 16 }}
              />
            )}
            <div style={{ lineHeight: 1.8, whiteSpace: 'pre-wrap' }}>{previewNote.content}</div>
            <Button
              type="primary"
              block
              style={{ marginTop: 24 }}
              onClick={() => setPreviewNote(null)}
            >
              关闭
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
