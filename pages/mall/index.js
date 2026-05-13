Page({
  data: {
    currentCategory: '全部',
    currentTab: 'home',
    // 原始商品列表
    allGoods: [
      {
        id: 1,
        name: '2024新款手机',
        description: '超长续航，6.7英寸大屏',
        price: 2999,
        image: '/images/1.jpg',
        category: '数码'
      },
      {
        id: 2,
        name: '时尚休闲运动套装',
        description: '舒适面料，时尚设计',
        price: 199,
        image: '/images/2.jpg',
        category: '服装'
      },
      {
        id: 3,
        name: '进口零食大礼包',
        description: '多种美味，快乐分享',
        price: 99,
        image: '/images/7.jpg',
        category: '食品'
      },
      {
        id: 4,
        name: '智能手表',
        description: '24小时心率监测',
        price: 599,
        image: '/images/6.jpg',
        category: '数码'
      }
    ],
    // 展示的商品列表
    goodsList: [],
    cartCount: 0,
    searchKeyword: ''
  },

  onLoad() {
    // 初始化时显示所有商品
    this.setData({
      goodsList: this.data.allGoods
    })
  },

  onShow() {
    this.loadCartCount()
  },

  // 搜索功能
  onSearch(e) {
    const keyword = e.detail.value.trim().toLowerCase()
    this.setData({ searchKeyword: keyword })
    this.filterGoods()
  },

  // 切换分类
  changeCategory(e) {
    const category = e.currentTarget.dataset.category
    this.setData({ currentCategory: category })
    this.filterGoods()
  },

  // 过滤商品
  filterGoods() {
    const { allGoods, currentCategory, searchKeyword } = this.data
    
    let filteredGoods = allGoods

    // 先按分类筛选
    if (currentCategory !== '全部') {
      filteredGoods = filteredGoods.filter(item => 
        item.category === currentCategory
      )
    }

    // 再按关键词搜索
    if (searchKeyword) {
      filteredGoods = filteredGoods.filter(item => 
        item.name.toLowerCase().includes(searchKeyword) ||
        item.description.toLowerCase().includes(searchKeyword) ||
        item.category.toLowerCase().includes(searchKeyword)
      )
    }

    // 更新显示的商品列表
    this.setData({
      goodsList: filteredGoods
    })

    // 如果没有搜索结果，显示提示
    if (filteredGoods.length === 0) {
      wx.showToast({
        title: '没有找到相关商品',
        icon: 'none'
      })
    }
  },

  // 加载购物车数量
  async loadCartCount() {
    const userInfo = getApp().globalData.userInfo
    if (!userInfo || !userInfo._id) {
      this.setData({ cartCount: 0 })
      return
    }

    try {
      const db = wx.cloud.database()
      const _ = db.command
      const { total } = await db.collection('product').where(
        _.and([
          { userId: userInfo._id },
          _.or([{ inCart: true }, { incart: true }])
        ])
      ).count()
      
      this.setData({
        cartCount: total
      })
    } catch (error) {
      console.error('获取购物车数量失败', error)
      wx.showToast({
        title: (error && (error.errMsg || error.message)) ? (error.errMsg || error.message) : '获取购物车数量失败',
        icon: 'none'
      })
      this.setData({ cartCount: 0 })
    }
  },

  // 添加到购物车
  async addToCart(e) {
    const { id } = e.currentTarget.dataset
    const product = this.data.allGoods.find(item => item.id === id)
    
    console.log('添加商品:', product) // 调试日志

    if (!product) {
      console.error('未找到商品信息')
      return
    }

    const userInfo = getApp().globalData.userInfo
    console.log('当前登录态:', userInfo)
    if (!userInfo || !userInfo._id) {
      wx.showToast({
        title: '请先登录',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: '添加中...'
    })

    try {
      const db = wx.cloud.database()
      const _ = db.command

      const { data } = await db.collection('product').where(
        _.and([
          { productId: id },
          { userId: userInfo._id },
          _.or([{ inCart: true }, { incart: true }])
        ])
      ).get()

      console.log('购物车查询结果:', data)

      if (data.length > 0) {
        await db.collection('product').doc(data[0]._id).update({
          data: {
            quantity: data[0].quantity + 1
          }
        })
        console.log('购物车数量更新成功:', data[0]._id)
      } else {
        const addRes = await db.collection('product').add({
          data: {
            userId: userInfo._id,
            productId: id,
            name: product.name,
            price: product.price,
            image: product.image,
            description: product.description,
            quantity: 1,
            inCart: true,
            incart: true,
            createTime: db.serverDate()
          }
        })
        console.log('购物车新增成功:', addRes)

        try {
          const { data: addedDoc } = await db.collection('product').doc(addRes._id).get()
          console.log('购物车新增记录详情:', addedDoc)
        } catch (e) {
          console.error('读取新增购物车记录失败:', e)
        }
      }

      this.loadCartCount()
    } catch (error) {
      wx.hideLoading()
      console.error('添加到购物车失败', error)
      wx.showToast({
        title: '添加失败: ' + (error.errMsg || error.message || '未知错误'),
        icon: 'error'
      })
    }
  },

  // 立即购买
  buyNow(e) {
    const { id } = e.currentTarget.dataset
    const product = this.data.allGoods.find(item => item.id === id)
    
    if (!product) return
    
    wx.navigateTo({
      url: `/pages/purchase/index?id=${id}&name=${encodeURIComponent(product.name)}&price=${product.price}&image=${product.image}`
    })
  },

  // 跳转到购物车页面
  goToCart() {
    wx.switchTab({
      url: '/pages/cart/index'
    })
  },

  goToDetail() {},

  // 切换底部标签
  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({
      currentTab: tab
    })
  }
})