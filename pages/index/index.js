Page({
  data: {
    username: '',
    password: '',
    isAdmin: false
  },

  onLoad() {
    this.initDefaultAccounts()
  },

  // 初始化默认账号
  async initDefaultAccounts() {
    try {
      const db = wx.cloud.database()
      
      // 检查并创建管理员账号
      const adminResult = await db.collection('admin').where({
        username: 'admin'
      }).get()
      
      if (adminResult.data.length === 0) {
        // 创建默认管理员账号
        await db.collection('admin').add({
          data: {
            username: 'admin',
            password: '123456',
            createTime: db.serverDate(),
            updateTime: db.serverDate(),
            role: 'admin',
            phone: ''
          }
        })
        console.log('默认管理员账号创建成功')
      }

      // 检查并创建用户账号
      const userResult = await db.collection('user').where({
        username: 'admin'
      }).get()
      
      if (userResult.data.length === 0) {
        // 创建默认用户账号
        await db.collection('user').add({
          data: {
            username: 'admin',
            password: '123456',
            createTime: db.serverDate(),
            updateTime: db.serverDate(),
            role: 'user',
            phone: ''
          }
        })
        console.log('默认用户账号创建成功')
      }

    } catch (error) {
      console.error('初始化默认账号失败', error)
    }
  },

  // 切换登录类型
  switchLoginType() {
    this.setData({
      isAdmin: !this.data.isAdmin
    })
  },

  // 登录处理
  async handleLogin() {
    const { username, password, isAdmin } = this.data

    if (!username || !password) {
      wx.showToast({
        title: '请输入账号和密码',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '登录中...'
    })

    try {
      const db = wx.cloud.database()
      // 根据登录类型查询不同的集合
      const collection = isAdmin ? 'admin' : 'user'
      
      const { data } = await db.collection(collection).where({
        username: username,
        password: password
      }).get()

      if (data.length > 0) {
        const userInfo = data[0]
        // 存储用户信息到全局
        getApp().globalData.userInfo = {
          ...userInfo,
          isAdmin: isAdmin
        }
        
        // 存储到本地
        wx.setStorageSync('userInfo', {
          ...userInfo,
          isAdmin: isAdmin
        })

        wx.showToast({
          title: '登录成功',
          icon: 'success'
        })

        // 根据用户类型跳转到不同页面
        if (isAdmin) {
          wx.redirectTo({
            url: '/pages/admin/index'
          })
        } else {
          wx.switchTab({
            url: '/pages/mall/index'
          })
        }
      } else {
        wx.showToast({
          title: '账号或密码错误',
          icon: 'none'
        })
      }
    } catch (error) {
      console.error('登录失败', error)
      wx.showToast({
        title: '登录失败',
        icon: 'error'
      })
    }

    wx.hideLoading()
  }
}) 