Page({
  data: {
    users: [],
    showModal: false,
    isEdit: false,
    currentId: '',
    formData: {
      username: '',
      password: '',
      phone: '',
      userType: 0
    },
    userTypes: ['普通用户', '管理员'],
    searchKeyword: ''
  },

  onLoad() {
    console.log('页面加载')
    this.loadUsers()
  },

  onShow() {
    console.log('页面显示')
    this.loadUsers()
  },

  // 加载用户列表
  async loadUsers() {
    console.log('开始加载用户列表')
    wx.showLoading({
      title: '加载中...'
    })

    try {
      const db = wx.cloud.database()
      const { data } = await db.collection('user')
        .orderBy('createTime', 'desc')
        .limit(20)
        .get()
      
      console.log('获取到的原始数据:', data)

      if (!data || data.length === 0) {
        console.log('没有找到用户数据')
        this.setData({ users: [] })
        wx.hideLoading()
        return
      }

      // 格式化用户数据
      const users = data.map(user => {
        console.log('处理用户数据:', user)
        return {
          _id: user._id,
          username: user.username || '未设置用户名',
          nickName: user.nickName || user.username || '未设置昵称', // 优先使用昵称，其次使用用户名
          phone: user.phone || '未绑定',
          createTime: user.createTime ? this.formatTime(user.createTime) : '未知',
          role: user.role || 'user'
        }
      })
      
      console.log('处理后的用户数据:', users)
      
      this.setData({ users })

    } catch (error) {
      console.error('加载用户列表失败:', error)
    } finally {
      wx.hideLoading()
    }
  },

  // 搜索用户
  onSearch(e) {
    const keyword = e.detail.value.toLowerCase()
    const db = wx.cloud.database()
    const _ = db.command
    
    wx.showLoading({
      title: '搜索中...'
    })

    db.collection('user')
      .where(_.or([
        {
          username: db.RegExp({
            regexp: keyword,
            options: 'i'
          })
        },
        {
          phone: db.RegExp({
            regexp: keyword,
            options: 'i'
          })
        }
      ]))
      .get()
      .then(res => {
        const users = res.data.map(user => ({
          ...user,
          createTime: user.createTime ? this.formatTime(user.createTime) : '未知'
        }))
        this.setData({ users })
        wx.hideLoading()
      })
      .catch(err => {
        console.error('搜索失败', err)
        wx.hideLoading()
        wx.showToast({
          title: '搜索失败',
          icon: 'error'
        })
      })
  },

  // 显示添加用户弹窗
  showAddUserModal() {
    this.setData({
      showModal: true,
      isEdit: false,
      formData: {
        username: '',
        password: '',
        phone: '',
        userType: 0
      }
    })
  },

  // 显示编辑用户弹窗
  editUser(e) {
    const { id } = e.currentTarget.dataset
    const user = this.data.users.find(u => u._id === id)
    console.log('要编辑的用户:', user) // 调试日志
    
    if (user) {
      this.setData({
        showModal: true,
        isEdit: true,
        currentId: id,
        formData: {
          username: user.username || '',
          password: '',  // 不显示原密码
          phone: user.phone || '',
          userType: 0
        }
      })
    }
  },

  // 删除用户
  async deleteUser(e) {
    const { id } = e.currentTarget.dataset
    console.log('准备删除用户:', id)
    
    wx.showModal({
      title: '提示',
      content: '确定要删除该用户吗？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({
            title: '删除中...'
          })

          try {
            const db = wx.cloud.database()
            const result = await db.collection('user').doc(id).remove()
            console.log('删除结果:', result)
            
            wx.hideLoading()
            wx.showToast({
              title: '删除成功',
              icon: 'success'
            })
            
            // 重新加载用户列表
            this.loadUsers()
          } catch (error) {
            console.error('删除失败:', error)
            wx.hideLoading()
            wx.showToast({
              title: '删除失败: ' + error.errMsg,
              icon: 'none'
            })
          }
        }
      }
    })
  },

  // 提交表单
  async submitForm() {
    const { formData, isEdit, currentId } = this.data
    
    console.log('提交的表单数据:', formData)
    
    if (!formData.username.trim()) {
      wx.showToast({
        title: '请输入用户名',
        icon: 'none'
      })
      return
    }

    if (!isEdit && !formData.password.trim()) {
      wx.showToast({
        title: '请输入密码',
        icon: 'none'
      })
      return
    }

    wx.showLoading({
      title: isEdit ? '更新中...' : '添加中...'
    })

    try {
      const db = wx.cloud.database()
      
      if (isEdit) {
        // 更新用户
        const updateData = {
          username: formData.username.trim(),
          nickName: formData.username.trim(), // 默认使用用户名作为昵称
          phone: formData.phone.trim(),
          updateTime: db.serverDate()
        }
        
        if (formData.password.trim()) {
          updateData.password = formData.password.trim()
        }
        
        const result = await db.collection('user').doc(currentId).update({
          data: updateData
        })
        console.log('更新结果:', result)
      } else {
        // 添加用户
        const result = await db.collection('user').add({
          data: {
            username: formData.username.trim(),
            nickName: formData.username.trim(), // 默认使用用户名作为昵称
            password: formData.password.trim(),
            phone: formData.phone.trim(),
            role: 'user',
            createTime: db.serverDate(),
            updateTime: db.serverDate()
          }
        })
        console.log('添加结果:', result)
      }

      wx.hideLoading()
      wx.showToast({
        title: isEdit ? '更新成功' : '添加成功',
        icon: 'success'
      })
      
      this.hideModal()
      this.loadUsers()
    } catch (error) {
      console.error('操作失败:', error)
      wx.hideLoading()
      wx.showToast({
        title: '操作失败: ' + error.errMsg,
        icon: 'none'
      })
    }
  },

  // 隐藏弹窗
  hideModal() {
    this.setData({
      showModal: false
    })
  },

  // 格式化时间
  formatTime(date) {
    if (typeof date === 'object') {
      const year = date.getFullYear()
      const month = (date.getMonth() + 1).toString().padStart(2, '0')
      const day = date.getDate().toString().padStart(2, '0')
      const hour = date.getHours().toString().padStart(2, '0')
      const minute = date.getMinutes().toString().padStart(2, '0')
      return `${year}-${month}-${day} ${hour}:${minute}`
    }
    return '未知时间'
  },

  // 监听输入框变化
  onInputChange(e) {
    const { field } = e.currentTarget.dataset
    const { value } = e.detail
    
    this.setData({
      [`formData.${field}`]: value
    })
    
    console.log('表单数据更新:', this.data.formData) // 调试日志
  }
}) 