import React, { useState, useEffect, useRef } from 'react'
import { Button, Modal, Select, Radio, Tag, Popconfirm, message, Space } from 'antd'
import {
  PlusOutlined,
  ShareAltOutlined,
  DeleteOutlined,
  EnvironmentOutlined,
} from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import WorldMap from '../components/WorldMap'

export default function MapPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const mapRef = useRef(null)

  const [cities, setCities] = useState([])
  const [availableCities, setAvailableCities] = useState([])
  const [modalOpen, setModalOpen] = useState(false)
  const [selectedCity, setSelectedCity] = useState(null)
  const [status, setStatus] = useState('visited')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      const [citiesRes, availRes] = await Promise.all([
        api.get('/cities'),
        api.get('/cities/available'),
      ])
      setCities(citiesRes.data)
      setAvailableCities(availRes.data)
    } catch {}
  }

  const handleAddCity = async () => {
    if (!selectedCity) return
    setLoading(true)
    try {
      await api.post('/cities', { name: selectedCity, status })
      message.success(status === 'visited' ? '已标记为去过 ✈️' : '已加入心愿单 🌟')
      setModalOpen(false)
      setSelectedCity(null)
      loadData()
    } catch (err) {
      message.error(err.response?.data?.detail || '添加失败')
    } finally {
      setLoading(false)
    }
  }

  const handleDeleteCity = async (cityId) => {
    try {
      await api.delete(`/cities/${cityId}`)
      message.success('已移除')
      loadData()
    } catch {}
  }

  const handlePinClick = (city) => {
    Modal.confirm({
      title: city.name,
      content: (
        <div>
          <p>{city.country}</p>
          <Tag color={city.status === 'visited' ? '#E87461' : '#5B9BD5'}>
            {city.status === 'visited' ? '已去过' : '想去'}
          </Tag>
        </div>
      ),
      okText: '移除',
      okButtonProps: { danger: true },
      cancelText: '关闭',
      onOk: () => handleDeleteCity(city.id),
    })
  }

  // Filter out cities already added
  const existingNames = new Set(cities.map((c) => c.name))
  const filterOptions = availableCities
    .filter((c) => !existingNames.has(c.name))
    .map((c) => ({ label: `${c.name}，${c.country}`, value: c.name }))

  const visitedCount = cities.filter((c) => c.status === 'visited').length
  const wantedCount = cities.filter((c) => c.status === 'wanted').length

  if (user?.role === 'admin') {
    navigate('/admin')
    return null
  }

  return (
    <div className="map-page">
      <div className="map-header">
        <h1>我的足迹地图</h1>
        <p>标记每一个到过的城市，绘制属于你的旅行地图</p>
      </div>

      <WorldMap ref={mapRef} cities={cities} onPinClick={handlePinClick} />

      <div className="map-legend">
        <div className="legend-item">
          <div className="legend-dot visited" />
          <span>去过 ({visitedCount})</span>
        </div>
        <div className="legend-item">
          <div className="legend-dot wanted" />
          <span>想去 ({wantedCount})</span>
        </div>
      </div>

      <div className="map-actions">
        <Button type="primary" icon={<PlusOutlined />} size="large" onClick={() => setModalOpen(true)}>
          添加城市
        </Button>
        <Button icon={<ShareAltOutlined />} size="large" onClick={() => navigate('/share')} disabled={cities.length === 0}>
          分享地图
        </Button>
      </div>

      <div className="map-stats">
        <div className="stat-item">
          <div className="num visited">{visitedCount}</div>
          <div className="label">到过这里</div>
        </div>
        <div className="stat-item">
          <div className="num wanted">{wantedCount}</div>
          <div className="label">心之所向</div>
        </div>
        <div className="stat-item">
          <div className="num" style={{ color: '#E8915B' }}>
            {visitedCount + wantedCount}
          </div>
          <div className="label">足迹总计</div>
        </div>
      </div>

      {/* City list */}
      {cities.length > 0 && (
        <div className="city-list-panel">
          <h3>
            <EnvironmentOutlined /> 我的城市
          </h3>
          {cities.filter((c) => c.status === 'visited').length > 0 && (
            <div style={{ marginBottom: 12 }}>
              <div style={{ fontSize: 13, color: '#9B8E82', marginBottom: 8 }}>去过</div>
              <Space wrap>
                {cities
                  .filter((c) => c.status === 'visited')
                  .map((c) => (
                    <Tag
                      key={c.id}
                      closable
                      color="#E87461"
                      onClose={(e) => {
                        e.preventDefault()
                        handleDeleteCity(c.id)
                      }}
                    >
                      {c.name}
                    </Tag>
                  ))}
              </Space>
            </div>
          )}
          {cities.filter((c) => c.status === 'wanted').length > 0 && (
            <div>
              <div style={{ fontSize: 13, color: '#9B8E82', marginBottom: 8 }}>想去</div>
              <Space wrap>
                {cities
                  .filter((c) => c.status === 'wanted')
                  .map((c) => (
                    <Tag
                      key={c.id}
                      closable
                      color="#5B9BD5"
                      onClose={(e) => {
                        e.preventDefault()
                        handleDeleteCity(c.id)
                      }}
                    >
                      {c.name}
                    </Tag>
                  ))}
              </Space>
            </div>
          )}
        </div>
      )}

      {/* Add city modal */}
      <Modal
        title="添加城市"
        open={modalOpen}
        onOk={handleAddCity}
        onCancel={() => {
          setModalOpen(false)
          setSelectedCity(null)
        }}
        okText="添加"
        cancelText="取消"
        confirmLoading={loading}
        okButtonProps={{ disabled: !selectedCity }}
      >
        <div style={{ marginBottom: 16 }}>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>选择城市</div>
          <Select
            showSearch
            placeholder="搜索城市..."
            style={{ width: '100%' }}
            value={selectedCity}
            onChange={setSelectedCity}
            options={filterOptions}
            filterOption={(input, option) =>
              option.label.toLowerCase().includes(input.toLowerCase())
            }
            size="large"
          />
        </div>
        <div>
          <div style={{ marginBottom: 8, fontWeight: 500 }}>标记为</div>
          <Radio.Group value={status} onChange={(e) => setStatus(e.target.value)}>
            <Radio.Button value="visited">✈️ 去过</Radio.Button>
            <Radio.Button value="wanted">🌟 想去</Radio.Button>
          </Radio.Group>
        </div>
      </Modal>
    </div>
  )
}
