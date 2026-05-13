Page({
  data: {
    products: [],
    showModal: false,
    isEdit: false,
    currentId: '',
    formData: {
      name: '',
      description: '',
      price: '',
      stock: '',
      image: '',
      status: '下架'
    },
    searchKeyword: ''
  },

  onLoad() {
    this.initCollection()
  },

  // 初始化集合
  async initCollection() {
    try {
      const db = wx.cloud.database()
      
      // 尝试创建商品集合
      try {
        await db.createCollection('goods')
        console.log('goods集合创建成功')
      } catch (err) {
        console.log('goods集合已存在')
      }

      // 创建完集合后再初始化示例商品
      await this.initSampleProducts()
      
    } catch (error) {
      console.error('初始化集合失败:', error)
      wx.showToast({
        title: '系统初始化失败',
        icon: 'error'
      })
    }
  },

  // 加载商品列表
  async loadProducts() {
    wx.showLoading({
      title: '加载中...'
    })

    try {
      const db = wx.cloud.database()
      const { data } = await db.collection('goods').get()
      
      console.log('获取到的商品数据:', data)
      this.setData({ products: data })
    } catch (error) {
      console.error('加载商品列表失败:', error)
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      })
    }

    wx.hideLoading()
  },

  // 搜索商品
  onSearch(e) {
    const keyword = e.detail.value.toLowerCase()
    const db = wx.cloud.database()
    const _ = db.command
    
    db.collection('goods')
      .where(_.or([
        {
          name: db.RegExp({
            regexp: keyword,
            options: 'i'
          })
        },
        {
          description: db.RegExp({
            regexp: keyword,
            options: 'i'
          })
        }
      ]))
      .get()
      .then(res => {
        this.setData({ products: res.data })
      })
  },

  // 切换商品状态（上架/下架）
  async toggleStatus(e) {
    const { id, status } = e.currentTarget.dataset
    const newStatus = status === '上架' ? '下架' : '上架'

    wx.showLoading({
      title: '更新中...'
    })

    try {
      const db = wx.cloud.database()
      await db.collection('goods').doc(id).update({
        data: {
          status: newStatus,
          updateTime: db.serverDate()
        }
      })

      wx.showToast({
        title: `${newStatus}成功`,
        icon: 'success'
      })

      this.loadProducts()
    } catch (error) {
      console.error('更新状态失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'error'
      })
    }
  },

  // 显示添加商品弹窗
  showAddModal() {
    this.setData({
      showModal: true,
      isEdit: false,
      formData: {
        name: '',
        description: '',
        price: '',
        stock: '',
        image: '',
        status: '下架'
      }
    })
  },

  // 显示编辑商品弹窗
  editProduct(e) {
    const { id } = e.currentTarget.dataset
    const product = this.data.products.find(p => p._id === id)
    
    if (product) {
      this.setData({
        showModal: true,
        isEdit: true,
        currentId: id,
        formData: {
          name: product.name,
          description: product.description || '',
          price: product.price,
          stock: product.stock,
          image: product.image || '',
          status: product.status || '下架'
        }
      })
    }
  },

  // 删��商品
  deleteProduct(e) {
    const { id } = e.currentTarget.dataset
    
    wx.showModal({
      title: '提示',
      content: '确定要删除该商品吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({
            title: '删除中...'
          })

          try {
            const db = wx.cloud.database()
            await db.collection('goods').doc(id).remove()
            
            wx.showToast({
              title: '删除成功',
              icon: 'success'
            })
            
            this.loadProducts()
          } catch (error) {
            console.error('删除商品失败:', error)
            wx.showToast({
              title: '删除失败',
              icon: 'error'
            })
          }
        }
      }
    })
  },

  // 选择图片
  async chooseImage() {
    try {
      const { tempFilePaths } = await wx.chooseImage({
        count: 1,
        sizeType: ['compressed'],
        sourceType: ['album', 'camera']
      })

      if (tempFilePaths.length > 0) {
        wx.showLoading({
          title: '上传中...'
        })

        const cloudPath = `products/${Date.now()}-${Math.random().toString(36).slice(-6)}.${tempFilePaths[0].match(/\.(\w+)$/)[1]}`
        const { fileID } = await wx.cloud.uploadFile({
          cloudPath,
          filePath: tempFilePaths[0]
        })

        this.setData({
          'formData.image': fileID
        })

        wx.hideLoading()
      }
    } catch (error) {
      console.error('上传图片失败:', error)
      wx.showToast({
        title: '上传失败',
        icon: 'error'
      })
    }
  },

  // 提交表单
  async submitForm() {
    const { formData, isEdit, currentId } = this.data
    
    // 验证必填字段
    if (!formData.name || !formData.price || !formData.stock) {
      wx.showToast({
        title: '请填写必填项',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: isEdit ? '更新中...' : '添加中...'
    })

    try {
      const db = wx.cloud.database()
      
      const productData = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        price: parseFloat(formData.price),
        stock: parseInt(formData.stock),
        image: formData.image,
        status: formData.status,
        updateTime: db.serverDate()
      }

      if (isEdit) {
        await db.collection('goods').doc(currentId).update({
          data: productData
        })
      } else {
        productData.createTime = db.serverDate()
        await db.collection('goods').add({
          data: productData
        })
      }

      wx.showToast({
        title: isEdit ? '更新成功' : '添加成功',
        icon: 'success'
      })
      
      this.hideModal()
      this.loadProducts()
    } catch (error) {
      console.error('操作失败:', error)
      wx.showToast({
        title: '操作失败',
        icon: 'error'
      })
    }
  },

  // 监听输入框变化
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    const { value } = e.detail
    
    this.setData({
      [`formData.${field}`]: value
    })
  },

  // 隐藏弹窗
  hideModal() {
    this.setData({
      showModal: false
    })
  },

  // 初始化示例商品
  async initSampleProducts() {
    wx.showLoading({
      title: '初始化商品...'
    })

    try {
      const db = wx.cloud.database()
      const { data } = await db.collection('goods').get()
      
      // 如果商品集合为空，添加示例商品
      if (data.length === 0) {
        const sampleProducts = [
          {
            name: '新鲜水果',
            description: '应季水果，新鲜美味',
            price: 29.9,
            stock: 100,
            image: '/images/R.jpg',
            status: '上架',
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          },
          {
            name: 'iPhone 15 Pro',
            description: '苹果最新旗舰手机',
            price: 7999,
            stock: 50,
            image: '/images/0.jpg',
            status: '上架',
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          },
          {
            name: '有机蔬菜',
            description: '无农药，绿色健康',
            price: 19.9,
            stock: 200,
            image: '/images/R.jpg',
            status: '上架',
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          },
          {
            name: '华为 Mate 60 Pro',
            description: '华为最新旗舰手���',
            price: 6999,
            stock: 30,
            image: '/images/0.jpg',
            status: '上架',
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        ]

        // 批量添加示例商品
        for (const product of sampleProducts) {
          await db.collection('goods').add({
            data: product
          })
          console.log('添加示例商品:', product.name)
        }

        wx.showToast({
          title: '示例商品已添加',
          icon: 'success'
        })
      }

      // 加载商品列表
      this.loadProducts()
      
    } catch (error) {
      console.error('初始化示例商品失败:', error)
      wx.showToast({
        title: '初始化商品失败',
        icon: 'error'
      })
    } finally {
      wx.hideLoading()
    }
  }
}) 