import React, { useState, useEffect } from 'react'
import { Input, Select, Button, Modal, Form, Upload, message, Empty } from 'antd'
import {
  PlusOutlined,
  SearchOutlined,
  EnvironmentOutlined,
  CameraOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'

export default function Notes() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const [notes, setNotes] = useState([])
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(false)
  const [search, setSearch] = useState('')
  const [filterCity, setFilterCity] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [form] = Form.useForm()
  const [fileList, setFileList] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [myCities, setMyCities] = useState([])

  useEffect(() => {
    loadNotes()
    loadCities()
    if (user?.role === 'user') {
      loadMyCities()
    }
  }, [filterCity, search])

  const loadNotes = async () => {
    setLoading(true)
    try {
      const params = {}
      if (filterCity) params.city = filterCity
      if (search) params.search = search
      const res = await api.get('/notes', { params })
      setNotes(res.data)
    } catch {}
    setLoading(false)
  }

  const loadCities = async () => {
    try {
      const res = await api.get('/notes/cities')
      setCities(res.data)
    } catch {}
  }

  const loadMyCities = async () => {
    try {
      const res = await api.get('/cities')
      setMyCities(res.data.filter((c) => c.status === 'visited'))
    } catch {}
  }

  const handleCreate = async (values) => {
    setSubmitting(true)
    try {
      const formData = new FormData()
      formData.append('title', values.title)
      formData.append('content', values.content)
      formData.append('city_name', values.city_name)
      if (fileList.length > 0 && fileList[0].originFileObj) {
        formData.append('image', fileList[0].originFileObj)
      }
      await api.post('/notes', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      message.success('游记已提交，等待审核 ✨')
      setCreateOpen(false)
      form.resetFields()
      setFileList([])
      loadNotes()
    } catch (err) {
      message.error(err.response?.data?.detail || '发布失败')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="notes-page">
      <div className="notes-header">
        <h1>游记广场</h1>
        <div className="notes-filters">
          <Input
            prefix={<SearchOutlined />}
            placeholder="搜索游记..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: 200 }}
            allowClear
          />
          <Select
            placeholder="按城市筛选"
            value={filterCity || undefined}
            onChange={(v) => setFilterCity(v || '')}
            allowClear
            style={{ width: 160 }}
            options={cities.map((c) => ({ label: `${c.name} (${c.count})`, value: c.name }))}
          />
          {user?.role === 'user' && (
            <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateOpen(true)}>
              写游记
            </Button>
          )}
        </div>
      </div>

      {notes.length === 0 && !loading ? (
        <div className="empty-state">
          <EnvironmentOutlined style={{ fontSize: 64, opacity: 0.2 }} />
          <h3>暂无游记</h3>
          <p>成为第一个分享旅行故事的人吧！</p>
        </div>
      ) : (
        <div className="notes-grid">
          {notes.map((note) => (
            <div key={note.id} className="note-card" onClick={() => navigate(`/notes/${note.id}`)}>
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
                <div className="note-card-excerpt">{note.content}</div>
                <div className="note-card-footer">
                  <div className="note-card-author">
                    <span>{note.username}</span>
                  </div>
                  <div>
                    ❤️ {note.like_count} · 💬 {note.comment_count}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Note Modal */}
      <Modal
        title="写游记"
        open={createOpen}
        onCancel={() => {
          setCreateOpen(false)
          form.resetFields()
          setFileList([])
        }}
        onOk={() => form.submit()}
        okText="发布"
        cancelText="取消"
        confirmLoading={submitting}
        width={600}
      >
        <Form form={form} onFinish={handleCreate} layout="vertical">
          <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="给你的游记起个名字" maxLength={100} />
          </Form.Item>

          <Form.Item
            name="city_name"
            label="城市"
            rules={[{ required: true, message: '请选择城市' }]}
          >
            <Select
              showSearch
              placeholder="选择你去过的城市"
              options={myCities.map((c) => ({ label: c.name, value: c.name }))}
              filterOption={(input, option) =>
                option.label.toLowerCase().includes(input.toLowerCase())
              }
            />
          </Form.Item>

          <Form.Item name="content" label="正文" rules={[{ required: true, message: '请输入内容' }]}>
            <Input.TextArea rows={6} placeholder="记录你的旅行故事..." maxLength={5000} showCount />
          </Form.Item>

          <Form.Item label="配图（可选）">
            <Upload
              listType="picture-card"
              maxCount={1}
              fileList={fileList}
              beforeUpload={() => false}
              onChange={({ fileList }) => setFileList(fileList)}
              accept="image/*"
            >
              {fileList.length === 0 && (
                <div>
                  <CameraOutlined style={{ fontSize: 24 }} />
                  <div style={{ marginTop: 8 }}>添加图片</div>
                </div>
              )}
            </Upload>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  )
}
