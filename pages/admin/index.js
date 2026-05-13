Page({
  data: {
    totalOrders: 0,
    totalProducts: 0,
    totalUsers: 0,
    todayOrders: 0
  },

  onLoad() {
    this.loadStatistics()
  },

  // 加载统计数据
  async loadStatistics() {
    try {
      const db = wx.cloud.database()
      
      const safeCount = async (collectionName, where) => {
        try {
          if (where) {
            const { total } = await db.collection(collectionName).where(where).count()
            return total
          }
          const { total } = await db.collection(collectionName).count()
          return total
        } catch (err) {
          console.error(`统计集合${collectionName}失败`, err)
          return 0
        }
      }

      // 订单统计（你若未建 orders 集合，这里会自动按 0 处理）
      const orderTotal = await safeCount('orders')

      // 商品总数：你的商品集合叫 goods
      const productTotal = await safeCount('goods')

      // 用户总数：你的用户集合叫 user
      const userTotal = await safeCount('user')

      // 今日订单数
      const today = new Date()
      today.setHours(0, 0, 0, 0)
      const todayOrderTotal = await safeCount('orders', {
        createTime: db.command.gte(today)
      })

      this.setData({
        totalOrders: orderTotal,
        totalProducts: productTotal,
        totalUsers: userTotal,
        todayOrders: todayOrderTotal
      })
    } catch (error) {
      console.error('加载统计数据失败', error)
    }
  },

  // 页面导航
  navigateTo(e) {
    const page = e.currentTarget.dataset.page
    wx.navigateTo({
      url: `/pages/admin/${page}/index`,
      fail: (error) => {
        console.error('导航失败', error)
        wx.showToast({
          title: '功能开发中',
          icon: 'none'
        })
      }
    })
  },

  // 退出登录
  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success: (res) => {
        if (res.confirm) {
          getApp().globalData.userInfo = null
          wx.removeStorageSync('userInfo')
          wx.reLaunch({
            url: '/pages/index/index'
          })
        }
      }
    })
  }
}) 