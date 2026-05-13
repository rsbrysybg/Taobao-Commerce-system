Page({
  data: {
    goods: null,
    items: [],
    quantity: 1,
    receiver: '',
    phone: '',
    address: '',
    totalPrice: 0,
    fromCart: false,
    cartItemCount: 0
  },

  onLoad(options) {
    const fromCart = options.from === 'cart'
    if (fromCart) {
      const checkoutItems = (getApp().globalData.checkoutItems || []).map(item => ({
        cartDocId: item.cartDocId,
        productId: item.productId,
        name: item.name,
        price: item.price,
        image: item.image,
        description: item.description,
        quantity: item.quantity
      }))

      const total = checkoutItems.reduce((sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0), 0)
      const cartItemCount = checkoutItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)

      this.setData({
        fromCart: true,
        items: checkoutItems,
        goods: checkoutItems[0] || null,
        totalPrice: total.toFixed(2),
        cartItemCount
      })
      return
    }

    const goodsId = options.id
    const decodedName = options.name ? decodeURIComponent(options.name) : ''
    const decodedImage = options.image ? decodeURIComponent(options.image) : ''
    const goods = {
      id: goodsId,
      name: decodedName,
      price: parseFloat(options.price),
      image: decodedImage
    }

    this.setData({
      fromCart: false,
      goods,
      items: [],
      totalPrice: goods.price
    })
  },

  // 减少数量
  decreaseQuantity() {
    if (this.data.quantity > 1) {
      this.setData({
        quantity: this.data.quantity - 1,
        totalPrice: (this.data.quantity - 1) * this.data.goods.price
      })
    }
  },

  // 增加数量
  increaseQuantity() {
    this.setData({
      quantity: this.data.quantity + 1,
      totalPrice: (this.data.quantity + 1) * this.data.goods.price
    })
  },

  // 手动输入数量
  onQuantityInput(e) {
    const quantity = parseInt(e.detail.value) || 1
    this.setData({
      quantity,
      totalPrice: quantity * this.data.goods.price
    })
  },

  onReceiverInput(e) {
    this.setData({ receiver: e.detail.value })
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
  },

  onAddressInput(e) {
    this.setData({ address: e.detail.value })
  },

  // 提交订单
  async submitOrder() {
    const { goods, items, quantity, receiver, phone, address, totalPrice, fromCart } = this.data
    const userInfo = getApp().globalData.userInfo
    if (!userInfo || !userInfo._id) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    // 表单验证
    if (!receiver || !phone || !address) {
      wx.showToast({
        title: '请填写完整信息',
        icon: 'none'
      })
      return
    }

    // 手机号验证
    if (!/^1[3-9]\d{9}$/.test(phone)) {
      wx.showToast({
        title: '请输入正确的手机号',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '提交中...'
    })

    try {
      const db = wx.cloud.database()
      // 创建订单
      const orderItems = fromCart
        ? items
        : [{
          productId: goods.id,
          name: goods.name,
          price: goods.price,
          image: goods.image,
          quantity: quantity
        }]

      const orderTotal = fromCart
        ? Number(totalPrice)
        : Number((quantity * goods.price).toFixed(2))

      const addRes = await db.collection('orders').add({
        data: {
          userId: userInfo._id,
          items: orderItems,
          totalPrice: orderTotal,
          receiver: receiver,
          phone: phone,
          address: address,
          status: '待付款',
          createTime: db.serverDate()
        }
      })

      if (fromCart) {
        const cartDocIds = (items || []).map(it => it.cartDocId).filter(Boolean)
        if (cartDocIds.length > 0) {
          await Promise.all(
            cartDocIds.map(id => db.collection('product').doc(id).update({
              data: { inCart: false, incart: false }
            }))
          )
        }
        getApp().globalData.checkoutItems = []
      }

      wx.hideLoading()
      wx.showToast({
        title: '下单成功',
        icon: 'success',
        duration: 2000,
        success: () => {
          setTimeout(() => {
            wx.switchTab({
              url: '/pages/mall/index'
            })
          }, 2000)
        }
      })

    } catch (error) {
      wx.hideLoading()
      console.error('下单失败', error)
      wx.showToast({
        title: '下单失败，请重试',
        icon: 'error'
      })
    }
  }
}) 