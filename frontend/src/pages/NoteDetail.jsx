import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button, Input, Avatar, message, Spin, Popconfirm } from 'antd'
import {
  HeartOutlined,
  HeartFilled,
  CommentOutlined,
  ArrowLeftOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import dayjs from 'dayjs'

export default function NoteDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()

  const [note, setNote] = useState(null)
  const [loading, setLoading] = useState(true)
  const [commentText, setCommentText] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    loadNote()
  }, [id])

  const loadNote = async () => {
    setLoading(true)
    try {
      const res = await api.get(`/notes/${id}`)
      setNote(res.data)
    } catch {
      message.error('游记不存在')
      navigate('/notes')
    }
    setLoading(false)
  }

  const handleLike = async () => {
    try {
      const res = await api.post(`/notes/${id}/like`)
      setNote((prev) => ({
        ...prev,
        is_liked: res.data.liked,
        like_count: res.data.count,
      }))
    } catch {}
  }

  const handleComment = async () => {
    if (!commentText.trim()) return
    setSubmitting(true)
    try {
      await api.post(`/notes/${id}/comments`, { content: commentText })
      setCommentText('')
      loadNote()
      message.success('评论成功')
    } catch (err) {
      message.error(err.response?.data?.detail || '评论失败')
    }
    setSubmitting(false)
  }

  const handleDelete = async () => {
    try {
      await api.delete(`/notes/${id}`)
      message.success('已删除')
      navigate('/notes')
    } catch {}
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    )
  }

  if (!note) return null

  const isOwner = user?.id === note.user_id

  return (
    <div className="note-detail-page">
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/notes')}
        style={{ marginBottom: 16 }}
      >
        返回游记广场
      </Button>

      <div className="note-detail-header">
        <h1>{note.title}</h1>
        <div className="note-detail-meta">
          <Avatar size={28} style={{ backgroundColor: '#E8915B' }}>
            {note.username?.charAt(0).toUpperCase()}
          </Avatar>
          <span>{note.username}</span>
          <span>·</span>
          <EnvironmentOutlined />
          <span>{note.city_name}</span>
          <span>·</span>
          <span>{dayjs(note.created_at).format('YYYY-MM-DD')}</span>
        </div>
      </div>

      {note.image && <img src={note.image} alt="" className="note-detail-image" />}

      <div className="note-detail-content">{note.content}</div>

      <div className="note-detail-actions">
        <Button
          type={note.is_liked ? 'primary' : 'default'}
          icon={note.is_liked ? <HeartFilled /> : <HeartOutlined />}
          onClick={handleLike}
          disabled={!user || user.role === 'admin'}
        >
          {note.is_liked ? '已赞' : '点赞'} {note.like_count}
        </Button>
        <Button icon={<CommentOutlined />} disabled>
          评论 {note.comment_count}
        </Button>
        {isOwner && (
          <Popconfirm title="确定删除这篇游记吗？" onConfirm={handleDelete} okText="删除" cancelText="取消">
            <Button danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        )}
      </div>

      {/* Comments */}
      <div className="comments-section">
        <h3>评论 ({note.comments?.length || 0})</h3>

        {user && user.role === 'user' && (
          <div style={{ display: 'flex', gap: 12, marginBottom: 24, marginTop: 16 }}>
            <Avatar size={36} style={{ backgroundColor: '#E8915B', flexShrink: 0 }}>
              {user.username?.charAt(0).toUpperCase()}
            </Avatar>
            <div style={{ flex: 1 }}>
              <Input.TextArea
                rows={2}
                placeholder="写下你的评论..."
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={500}
              />
              <Button
                type="primary"
                size="small"
                style={{ marginTop: 8 }}
                onClick={handleComment}
                loading={submitting}
                disabled={!commentText.trim()}
              >
                发表评论
              </Button>
            </div>
          </div>
        )}

        {note.comments?.length === 0 && (
          <div style={{ textAlign: 'center', padding: 32, color: '#9B8E82' }}>暂无评论，来说两句吧～</div>
        )}

        {note.comments?.map((c) => (
          <div key={c.id} className="comment-item">
            <Avatar size={36} style={{ backgroundColor: '#F0C27A', color: '#4A3F35' }}>
              {c.username?.charAt(0).toUpperCase()}
            </Avatar>
            <div className="comment-body">
              <div className="comment-author">{c.username}</div>
              <div className="comment-text">{c.content}</div>
              <div className="comment-time">{dayjs(c.created_at).format('YYYY-MM-DD HH:mm')}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
