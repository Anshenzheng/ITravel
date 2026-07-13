import React, { useState, useEffect, useRef } from 'react'
import { Button, message, Spin } from 'antd'
import { DownloadOutlined, ArrowLeftOutlined, ShareAltOutlined } from '@ant-design/icons'
import { useNavigate } from 'react-router-dom'
import html2canvas from 'html2canvas'
import api from '../api'
import { useAuth } from '../context/AuthContext'
import WorldMap from '../components/WorldMap'

export default function SharePage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const shareRef = useRef(null)
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  useEffect(() => {
    loadCities()
  }, [])

  const loadCities = async () => {
    try {
      const res = await api.get('/cities')
      setCities(res.data)
    } catch {}
    setLoading(false)
  }

  const visitedCount = cities.filter((c) => c.status === 'visited').length
  const wantedCount = cities.filter((c) => c.status === 'wanted').length

  const handleExport = async () => {
    if (!shareRef.current) return
    setExporting(true)
    try {
      const canvas = await html2canvas(shareRef.current, {
        backgroundColor: '#FBF6F0',
        scale: 2,
        useCORS: true,
        logging: false,
      })
      const link = document.createElement('a')
      link.download = `足记-${user?.username}-足迹地图.png`
      link.href = canvas.toDataURL('image/png')
      link.click()
      message.success('图片已保存')
    } catch (err) {
      message.error('导出失败，请重试')
    }
    setExporting(false)
  }

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: 80 }}>
        <Spin size="large" />
      </div>
    )
  }

  return (
    <div className="share-page">
      <Button
        type="text"
        icon={<ArrowLeftOutlined />}
        onClick={() => navigate('/map')}
        style={{ marginBottom: 16 }}
      >
        返回地图
      </Button>

      <div style={{ textAlign: 'center', marginBottom: 24 }}>
        <h1 className="page-title">分享我的足迹</h1>
        <p className="text-light">保存为图片，记录你的旅行故事</p>
      </div>

      {/* Share Card - this is what gets exported */}
      <div ref={shareRef} className="share-card" style={{ marginBottom: 24 }}>
        <div className="share-card-header">
          <h2>🌍 {user?.username} 的足迹地图</h2>
          <p style={{ opacity: 0.9 }}>用足记记录每一步旅程</p>
        </div>

        <div className="share-card-body">
          <div className="share-card-stats">
            <div className="stat-item">
              <div className="num" style={{ color: '#E87461', fontSize: 36, fontWeight: 700 }}>
                {visitedCount}
              </div>
              <div className="label">到过的城市</div>
            </div>
            <div className="stat-item">
              <div className="num" style={{ color: '#5B9BD5', fontSize: 36, fontWeight: 700 }}>
                {wantedCount}
              </div>
              <div className="label">想去的地方</div>
            </div>
          </div>

          <WorldMap cities={cities} />

          <div className="map-legend" style={{ marginTop: 16 }}>
            <div className="legend-item">
              <div className="legend-dot visited" />
              <span>去过</span>
            </div>
            <div className="legend-item">
              <div className="legend-dot wanted" />
              <span>想去</span>
            </div>
          </div>
        </div>

        <div className="share-card-footer">
          足记 · 记录每一步足迹 · zuji.travel
        </div>
      </div>

      <div className="share-actions">
        <Button
          type="primary"
          icon={<DownloadOutlined />}
          size="large"
          onClick={handleExport}
          loading={exporting}
          disabled={cities.length === 0}
        >
          保存为图片
        </Button>
        <Button
          icon={<ShareAltOutlined />}
          size="large"
          onClick={() => {
            if (navigator.share) {
              navigator.share({
                title: '我的足迹地图',
                text: `我已经去过${visitedCount}个城市，快来足记记录你的旅行吧！`,
              })
            } else {
              navigator.clipboard.writeText(
                `我用足记记录了${visitedCount}个城市的旅行足迹，快来试试吧！`
              )
              message.success('文案已复制到剪贴板')
            }
          }}
        >
          分享到社交媒体
        </Button>
      </div>

      {cities.length === 0 && (
        <div style={{ textAlign: 'center', marginTop: 32, color: '#9B8E82' }}>
          还没有标记任何城市，先去 <a onClick={() => navigate('/map')}>足迹地图</a> 标记吧！
        </div>
      )}
    </div>
  )
}
