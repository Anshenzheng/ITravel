import React, { useState, useEffect } from 'react'
import { Form, Input, Button, message } from 'antd'
import { UserOutlined, LockOutlined } from '@ant-design/icons'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [loading, setLoading] = useState(false)
  const { user, login } = useAuth()
  const navigate = useNavigate()

  // 当 user 状态更新后，自动跳转
  useEffect(() => {
    if (user) {
      navigate('/')
    }
  }, [user, navigate])

  const onFinish = async (values) => {
    setLoading(true)
    try {
      await login(values.username, values.password)
      message.success('欢迎回来！')
      // 不直接 navigate，等 useEffect 检测 user 变化后跳转
    } catch (err) {
      message.error(err.response?.data?.detail || '登录失败')
      setLoading(false)
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <h1>🌍 足记</h1>
        <p className="subtitle">记录每一步足迹，珍藏每一段旅程</p>

        <Form onFinish={onFinish} size="large" autoComplete="off">
          <Form.Item name="username" rules={[{ required: true, message: '请输入用户名' }]}>
            <Input prefix={<UserOutlined />} placeholder="用户名" />
          </Form.Item>

          <Form.Item name="password" rules={[{ required: true, message: '请输入密码' }]}>
            <Input.Password prefix={<LockOutlined />} placeholder="密码" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={loading}>
              登录
            </Button>
          </Form.Item>
        </Form>

        <div className="auth-footer">
          还没有账户？ <Link to="/register">立即注册</Link>
        </div>
      </div>
    </div>
  )
}
