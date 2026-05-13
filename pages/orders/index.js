// pages/orders/index.js
Page({
	data: {
		statusTabs: ['全部', '待付款', '待发货', '待收货', '已完成', '已取消'],
		activeStatus: '全部',
		orders: [],
		loading: false
	},

	onLoad(options) {
		const type = options && options.type
		if (type) {
			this.setData({
				activeStatus: type
			})
		}
	},

	onShow() {
		this.loadOrders()
	},

	async loadOrders() {
		const userInfo = getApp().globalData.userInfo
		if (!userInfo || !userInfo._id) {
			this.setData({ orders: [] })
			wx.showToast({ title: '请先登录', icon: 'none' })
			return
		}

		if (this.data.loading) return
		this.setData({ loading: true })
		wx.showLoading({ title: '加载中...' })

		try {
			const db = wx.cloud.database()
			const _ = db.command
			const cond = [{ userId: userInfo._id }]
			if (this.data.activeStatus && this.data.activeStatus !== '全部') {
				cond.push({ status: this.data.activeStatus })
			}
			const { data } = await db.collection('orders').where(_.and(cond)).get()
			const orders = (data || []).map(o => {
				const dt = o.createTime instanceof Date ? o.createTime : (o.createTime && o.createTime.toDate ? o.createTime.toDate() : null)
				const timeText = dt ? `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : ''
				const itemCount = (o.items || []).reduce((sum, it) => sum + (Number(it.quantity) || 0), 0)
				return {
					...o,
					createTimeText: timeText,
					itemCount
				}
			})
			this.setData({ orders })
		} catch (e) {
			console.error('加载订单失败', e)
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

	onSelectStatus(e) {
		const status = e.currentTarget.dataset.status
		this.setData({ activeStatus: status })
		this.loadOrders()
	},

	onPullDownRefresh() {
		this.loadOrders()
	},

	goDetail(e) {
		const id = e.currentTarget.dataset.id
		if (!id) return
		wx.navigateTo({
			url: `/pages/order-detail/index?id=${id}`
		})
	}
})