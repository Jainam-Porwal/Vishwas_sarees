import { useState, useEffect } from 'react'
import { getOrders, getPdfUrl, getOwnerPhone } from '../lib/supabase'
import { sendToWhatsApp } from '../lib/whatsapp'
import { useAuth } from '../context/AuthContext'

export default function OrderHistory() {
    const { user } = useAuth()
    const [orders, setOrders] = useState([])
    const [isLoading, setIsLoading] = useState(true)
    const [toast, setToast] = useState(null)

    useEffect(() => {
        if (user) {
            loadOrders()
        }
    }, [user])

    const loadOrders = async () => {
        try {
            // If salesman, pass user.id to filter. usage of null means fetch all (for admin)
            const salesmanId = user?.role === 'salesman' ? user.id : null
            const data = await getOrders(100, salesmanId)
            setOrders(data)
        } catch (error) {
            console.error('Error loading orders:', error)
            showToast('Failed to load orders', 'error')
        } finally {
            setIsLoading(false)
        }
    }

    const showToast = (message, type = 'success') => {
        setToast({ message, type })
        setTimeout(() => setToast(null), 3000)
    }

    const handleViewPdf = (pdfPath) => {
        if (!pdfPath) {
            showToast('PDF not available', 'error')
            return
        }
        const url = getPdfUrl(pdfPath)
        window.open(url, '_blank')
    }

    const handleWhatsApp = async (order, type) => {
        if (!order.pdf_path) {
            showToast('PDF not available', 'error')
            return
        }

        const pdfUrl = getPdfUrl(order.pdf_path)

        // Create a mock order structure for the message
        const orderForMessage = {
            order_number: order.order_number,
            order_date: order.order_date,
            total_amount: order.total_amount,
            customers: order.customers,
            items: [{ item_name: 'See attached PDF for details', quantity: '', unit: '', price: '' }]
        }

        let phone = ''
        if (type === 'customer') {
            phone = order.customers?.phone || ''
        } else if (type === 'broker') {
            phone = order.customers?.broker_phone || ''
        } else if (type === 'owner') {
            phone = await getOwnerPhone() || ''
        }

        if (!phone) {
            showToast(`No ${type} phone number available`, 'error')
            return
        }

        sendToWhatsApp(phone, orderForMessage, pdfUrl)
    }

    const formatDate = (dateStr) => {
        return new Date(dateStr).toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric'
        })
    }

    if (isLoading) {
        return (
            <div className="loading">
                <span className="spinner"></span>
                Loading orders...
            </div>
        )
    }

    return (
        <div className="animate-fade-in">
            <h1 className="page-title">📋 Order History</h1>

            {orders.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📋</div>
                    <p>No orders found. Create your first order!</p>
                </div>
            ) : (
                <div className="orders-list">
                    {orders.map((order) => (
                        <div key={order.id} className="order-card">
                            <div className="order-info">
                                <h3>
                                    {order.order_number}
                                    <span className="text-muted text-sm" style={{ marginLeft: '0.5rem', fontWeight: 'normal' }}>
                                        • {order.customers?.name || 'Unknown Customer'}
                                    </span>
                                </h3>
                                <div className="order-meta">
                                    <span>📅 {formatDate(order.order_date)}</span>
                                    <span>📱 {order.customers?.phone || 'N/A'}</span>
                                    {order.customers?.broker_name && (
                                        <span>🤝 {order.customers.broker_name}</span>
                                    )}
                                </div>
                            </div>

                            <div className="flex items-center gap-4">
                                <div className="order-amount">
                                    ₹{(order.total_amount || 0).toLocaleString('en-IN')}
                                </div>

                                <div className="order-actions">
                                    <button
                                        className="btn-secondary btn-sm"
                                        onClick={() => handleViewPdf(order.pdf_path)}
                                        title="View PDF"
                                    >
                                        📄
                                    </button>
                                    <button
                                        className="btn-whatsapp btn-sm"
                                        onClick={() => handleWhatsApp(order, 'customer')}
                                        title="Send to Customer"
                                    >
                                        📱
                                    </button>
                                    {order.customers?.broker_phone && (
                                        <button
                                            className="btn-whatsapp btn-sm"
                                            onClick={() => handleWhatsApp(order, 'broker')}
                                            title="Send to Broker"
                                        >
                                            🤝
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Toast */}
            {toast && (
                <div className={`toast ${toast.type}`}>
                    {toast.type === 'success' ? '✓' : '✕'} {toast.message}
                </div>
            )}
        </div>
    )
}
