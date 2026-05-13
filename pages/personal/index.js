Page({
  data: {
    userInfo: null,
    tools: [
      { name: '收货地址', icon: '/images/address.png' },
      { name: '优惠券', icon: '/images/coupon.png' },
      { name: '客服', icon: '/images/service.png' },
      { name: '设置', icon: '/images/settings.png' },
      { name: '收藏', icon: '/images/favorite.png' },
      { name: '足迹', icon: '/images/footprint.png' },
      { name: '帮助中心', icon: '/images/help.png' },
      { name: '关于我们', icon: '/images/about.png' }
    ]
  },

  onLoad() {
    // 获取用户信息
    const userInfo = getApp().globalData.userInfo
    if (userInfo) {
      this.setData({ userInfo })
    }
  },

  // 查看全部订单
  viewAllOrders() {
    wx.navigateTo({
      url: '/pages/orders/index'
    })
  },

  // 查看特定类型的订单
  async goToOrders(e) {
    const type = e.currentTarget.dataset.type

    const userInfo = getApp().globalData.userInfo
    if (!userInfo || !userInfo._id) {
      wx.showToast({ title: '请先登录', icon: 'none' })
      return
    }

    if (type === '待付款') {
      try {
        const db = wx.cloud.database()
        const _ = db.command
        const { data } = await db.collection('orders').where(_.and([
          { userId: userInfo._id },
          { status: '待付款' }
        ])).get()

        if ((data || []).length === 1) {
          wx.navigateTo({
            url: `/pages/order-detail/index?id=${data[0]._id}`
          })
          return
        }
      } catch (err) {
        console.error('[personal] query pending orders failed:', err)
      }
    }

    wx.navigateTo({
      url: `/pages/orders/index?type=${type}`
    })
  },

  // 使用工具
  useTool(e) {
    const tool = e.currentTarget.dataset.tool
    switch(tool) {
      case '收货地址':
        wx.chooseAddress({
          success: (res) => {
            console.log('地址信息:', res)
          }
        })
        break
      case '客服':
        wx.showToast({
          title: '正在接入客服',
          icon: 'loading'
        })
        break
      // 其他工具的处理逻辑
      default:
        wx.showToast({
          title: '功能开发中',
          icon: 'none'
        })
    }
  },

  // 处理退出登录
  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          // 清除用户信息
          getApp().globalData.userInfo = null
          
          // 清除本地存储的登录状态
          wx.removeStorageSync('userInfo')
          
          // 跳转到登录页面
          wx.reLaunch({
            url: '/pages/index/index'
          })
          
          wx.showToast({
            title: '已退出登录',
            icon: 'success'
          })
        }
      }
    })
  }
}) 