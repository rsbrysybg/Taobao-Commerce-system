Page({
  data: {
    cartItems: [],
    allSelected: false,
    totalPrice: 0,
    selectedCount: 0
  },

  onShow() {
    this.loadCartItems()
  },

  // 加载购物车商品
  async loadCartItems() {
    const userInfo = getApp().globalData.userInfo
    if (!userInfo || !userInfo._id) {
      this.setData({ cartItems: [], allSelected: false, totalPrice: 0, selectedCount: 0 })
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '加载中...'
    })

    try {
      const db = wx.cloud.database()
      const _ = db.command
      const { data } = await db.collection('product').where(
        _.and([
          { userId: userInfo._id },
          _.or([{ inCart: true }, { incart: true }])
        ])
      ).get()

      console.log('[cart] loadCartItems filtered count:', data.length)

      if (data.length === 0) {
        try {
          const { data: allUserProducts } = await db.collection('product').where({
            userId: userInfo._id
          }).get()
          console.log('[cart] all products for user count:', allUserProducts.length)
          console.log('[cart] sample products:', allUserProducts.slice(0, 5).map(item => ({
            _id: item._id,
            productId: item.productId,
            inCart: item.inCart,
            incart: item.incart,
            quantity: item.quantity,
            createTime: item.createTime
          })))
        } catch (e) {
          console.error('[cart] fallback query by userId failed:', e)
        }
      }

      this.setData({
        cartItems: data.map(item => ({
          ...item,
          checked: false
        }))
      })

      this.calculateTotal()
      wx.hideLoading()
    } catch (error) {
      wx.hideLoading()
      console.error('加载购物车失败', error)
      wx.showToast({
        title: (error && (error.errMsg || error.message)) ? (error.errMsg || error.message) : '加载失败',
        icon: 'error'
      })
    }
  },

  // 更新商品数量
  async updateQuantity(e) {
    const userInfo = getApp().globalData.userInfo
    if (!userInfo || !userInfo._id) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    const { id } = e.currentTarget.dataset
    let { value } = e.detail
    value = parseInt(value) || 1
    
    if (value < 1) value = 1

    try {
      const db = wx.cloud.database()
      await db.collection('product').doc(id).update({
        data: {
          quantity: value
        }
      })

      const { cartItems } = this.data
      const index = cartItems.findIndex(item => item._id === id)
      if (index > -1) {
        cartItems[index].quantity = value
        this.setData({ cartItems })
        this.calculateTotal()
      }
    } catch (error) {
      console.error('更新数量失败', error)
      wx.showToast({
        title: '更新失败',
        icon: 'error'
      })
    }
  },

  // 增加数量
  async increaseQuantity(e) {
    const { id } = e.currentTarget.dataset
    const { cartItems } = this.data
    const item = cartItems.find(item => item._id === id)
    
    if (item) {
      await this.updateQuantity({
        currentTarget: { dataset: { id } },
        detail: { value: item.quantity + 1 }
      })
    }
  },

  // 减少数量
  async decreaseQuantity(e) {
    const { id } = e.currentTarget.dataset
    const { cartItems } = this.data
    const item = cartItems.find(item => item._id === id)
    
    if (item && item.quantity > 1) {
      await this.updateQuantity({
        currentTarget: { dataset: { id } },
        detail: { value: item.quantity - 1 }
      })
    }
  },

  // 删除商品
  async removeItem(e) {
    const userInfo = getApp().globalData.userInfo
    if (!userInfo || !userInfo._id) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    const { id } = e.currentTarget.dataset

    wx.showModal({
      title: '提示',
      content: '确定要删除这个商品吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            const db = wx.cloud.database()
            await db.collection('product').doc(id).update({
              data: {
                inCart: false,
                incart: false
              }
            })

            const { cartItems } = this.data
            const newCartItems = cartItems.filter(item => item._id !== id)

            this.setData({ cartItems: newCartItems })
            this.calculateTotal()

            wx.showToast({
              title: '删除成功',
              icon: 'success'
            })
          } catch (error) {
            console.error('删除失败', error)
            wx.showToast({
              title: '删除失败',
              icon: 'error'
            })
          }
        }
      }
    })
  },

  // 计算总价和选中数量
  calculateTotal() {
    const { cartItems } = this.data
    let totalPrice = 0
    let selectedCount = 0
    let allSelected = true

    cartItems.forEach(item => {
      if (item.checked) {
        totalPrice += item.price * item.quantity
        selectedCount += item.quantity
      } else {
        allSelected = false
      }
    })

    this.setData({
      totalPrice: totalPrice.toFixed(2),
      selectedCount,
      allSelected
    })
  },

  // 选择/取消选择商品
  toggleSelect(e) {
    const { id } = e.currentTarget.dataset
    const { cartItems } = this.data
    const index = cartItems.findIndex(item => item._id === id)
    
    if (index > -1) {
      cartItems[index].checked = !cartItems[index].checked
      this.setData({ cartItems })
      this.calculateTotal()
    }
  },

  // 全选/取消全选
  toggleSelectAll() {
    const { cartItems, allSelected } = this.data
    const newCartItems = cartItems.map(item => ({
      ...item,
      checked: !allSelected
    }))
    
    this.setData({
      cartItems: newCartItems,
      allSelected: !allSelected
    })
    this.calculateTotal()
  },

  // 结算
  checkout() {
    const selectedItems = this.data.cartItems.filter(item => item.checked)
    if (selectedItems.length === 0) {
      wx.showToast({
        title: '请选择商品',
        icon: 'none'
      })
      return
    }

    // 将选中的商品信息存储到全局数据中
    getApp().globalData.checkoutItems = selectedItems.map(item => ({
      ...item,
      cartDocId: item._id
    }))
    wx.navigateTo({
      url: '/pages/purchase/index?from=cart'
    })
  },

  goToMall() {
    wx.switchTab({
      url: '/pages/mall/index',
      fail: (error) => {
        console.error('跳转失败:', error)
        wx.redirectTo({
          url: '/pages/mall/index'
        })
      }
    })
  }
}) 