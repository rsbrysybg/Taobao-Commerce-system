// pages/order-detail/index.js
Page({

	/**
	 * 页面的初始数据
	 */
	data: {
		orderId: '',
		order: null,
		loading: false
	},

	/**
	 * 生命周期函数--监听页面加载
	 */
	onLoad(options) {
		const id = options && options.id
		if (!id) {
			wx.showToast({ title: '订单不存在', icon: 'none' })
			return
		}
		this.setData({ orderId: id })
	},

	/**
	 * 生命周期函数--监听页面初次渲染完成
	 */
	onReady() {

	},

	/**
	 * 生命周期函数--监听页面显示
	 */
	onShow() {
		this.loadOrder()
	},

	async loadOrder() {
		const userInfo = getApp().globalData.userInfo
		if (!userInfo || !userInfo._id) {
			wx.showToast({ title: '请先登录', icon: 'none' })
			return
		}

		if (!this.data.orderId) return
		if (this.data.loading) return
		this.setData({ loading: true })
		wx.showLoading({ title: '加载中...' })

		try {
			const db = wx.cloud.database()
			const res = await db.collection('orders').doc(this.data.orderId).get()
			const o = res && res.data
			if (!o) {
				wx.showToast({ title: '订单不存在', icon: 'none' })
				this.setData({ order: null })
				return
			}
			if (o.userId !== userInfo._id) {
				wx.showToast({ title: '无权限查看该订单', icon: 'none' })
				this.setData({ order: null })
				return
			}
			const dt = o.createTime instanceof Date ? o.createTime : (o.createTime && o.createTime.toDate ? o.createTime.toDate() : null)
			const timeText = dt ? `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : ''
			const itemCount = (o.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0)
			this.setData({
				order: {
					...o,
					createTimeText: timeText,
					itemCount
				}
			})
		} catch (e) {
			console.error('[order-detail] loadOrder failed:', e)
			wx.showToast({
				title: (e && (e.errMsg || e.message)) ? (e.errMsg || e.message) : '加载失败',
				icon: 'none'
			})
		} finally {
			wx.hideLoading()
			this.setData({ loading: false })
			wx.stopPullDownRefresh()
		}
	},

	onPullDownRefresh() {
		this.loadOrder()
	},

	async cancelOrder() {
		const order = this.data.order
		if (!order || !order._id) return
		if (order.status !== '待付款') {
			wx.showToast({ title: '当前订单不可取消', icon: 'none' })
			return
		}

		wx.showModal({
			title: '提示',
			content: '确定要取消该订单吗？',
			success: async (res) => {
				if (!res.confirm) return
				wx.showLoading({ title: '处理中...' })
				try {
					const db = wx.cloud.database()
					await db.collection('orders').doc(order._id).update({
						data: { status: '已取消' }
					})
					wx.showToast({ title: '已取消', icon: 'success' })
					this.loadOrder()
				} catch (e) {
					console.error('[order-detail] cancelOrder failed:', e)
					wx.showToast({ title: '取消失败', icon: 'none' })
				} finally {
					wx.hideLoading()
				}
			}
		})
	},

	async payNow() {
		const order = this.data.order
		if (!order || !order._id) return
		if (order.status !== '待付款') {
			wx.showToast({ title: '当前订单不可支付', icon: 'none' })
			return
		}

		wx.showModal({
			title: '立即支付',
			content: '模拟支付：支付成功后订单将变为“待发货”。',
			success: async (res) => {
				if (!res.confirm) return
				wx.showLoading({ title: '支付中...' })
				try {
					const db = wx.cloud.database()
					await db.collection('orders').doc(order._id).update({
						data: { status: '待发货' }
					})
					wx.showToast({ title: '支付成功', icon: 'success' })
					this.loadOrder()
				} catch (e) {
					console.error('[order-detail] payNow failed:', e)
					wx.showToast({ title: '支付失败', icon: 'none' })
				} finally {
					wx.hideLoading()
				}
			}
		})
	},

	/**
	 * 生命周期函数--监听页面隐藏
	 */
	onHide() {

	},

	/**
	 * 生命周期函数--监听页面卸载
	 */
	onUnload() {

	},

	/**
	 * 页面上拉触底事件的处理函数
	 */
	onReachBottom() {

	},

	/**
	 * 用户点击右上角分享
	 */
	onShareAppMessage() {

	}
})