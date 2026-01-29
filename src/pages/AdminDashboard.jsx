import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
    getOrders,
    deleteOrder,
    updateOrderStatus,
    getSalesmen,
    createSalesman,
    deleteSalesman
} from '../lib/supabase'

export default function AdminDashboard() {
    const { logout, isAdmin } = useAuth()
    const navigate = useNavigate()

    // Modal State
    const [deleteModal, setDeleteModal] = useState({ isOpen: false, type: null, id: null })

    // States
    const [orders, setOrders] = useState([])
    const [salesmen, setSalesmen] = useState([])
    const [loading, setLoading] = useState(true)
    const [activeTab, setActiveTab] = useState('orders') // 'orders' or 'salesmen'
    const [toast, setToast] = useState(null)

    // Form states
    const [newSalesman, setNewSalesman] = useState({ username: '', password: '' })

    useEffect(() => {
        if (!isAdmin) {
            navigate('/login')
            return
        }
        loadData()
    }, [isAdmin, navigate])

    const loadData = async () => {
        setLoading(true)
        try {
            const [ordersData, salesmenData] = await Promise.all([
                getOrders(100),
                getSalesmen()
            ])
            setOrders(ordersData)
            setSalesmen(salesmenData)
        } catch (error) {
            console.error('Error loading data:', error)
            showToast('Failed to load data', 'error')
        } finally {
            setLoading(false)
        }
    }

    const showToast = (message, type = 'success') => {
        setToast({ message, type })
        setTimeout(() => setToast(null), 3000)
    }

    // Order Actions
    const handleStatusUpdate = async (orderId, newStatus) => {
        try {
            await updateOrderStatus(orderId, newStatus)
            setOrders(orders.map(o => o.id === orderId ? { ...o, status: newStatus } : o))
            showToast(`Order status updated to ${newStatus}`)
        } catch (error) {
            showToast('Failed to update status', 'error')
        }
    }

    const handleDeleteClick = (type, id) => {
        setDeleteModal({ isOpen: true, type, id })
    }

    const confirmDelete = async () => {
        const { type, id } = deleteModal
        try {
            if (type === 'order') {
                await deleteOrder(id)
                setOrders(orders.filter(o => o.id !== id))
                showToast('Order deleted successfully')
            } else if (type === 'salesman') {
                await deleteSalesman(id)
                setSalesmen(salesmen.filter(s => s.id !== id))
                showToast('Salesman deleted successfully')
            }
        } catch (error) {
            showToast(`Failed to delete ${type}`, 'error')
        } finally {
            setDeleteModal({ isOpen: false, type: null, id: null })
        }
    }

    // Salesman Actions
    const handleCreateSalesman = async (e) => {
        e.preventDefault()
        try {
            await createSalesman(newSalesman.username, newSalesman.password)
            setNewSalesman({ username: '', password: '' })
            // Refresh list
            const updatedList = await getSalesmen()
            setSalesmen(updatedList)
            showToast('Salesman created successfully')
        } catch (error) {
            showToast(error.message || 'Failed to create salesman', 'error')
        }
    }

    const getStatusColor = (status) => {
        switch (status) {
            case 'Pending': return 'status-pending'
            case 'Ongoing': return 'status-ongoing'
            case 'Delivered': return 'status-delivered'
            default: return 'status-pending'
        }
    }

    if (loading) return <div className="loading">Loading admin dashboard...</div>

    return (
        <div className="animate-fade-in" style={{ padding: '2rem' }}>
            <div className="flex justify-between items-center mb-4">
                <h1>🛡️ Admin Dashboard</h1>
                <div className="flex gap-2">
                    <button onClick={() => navigate('/')} className="btn-secondary">View App</button>
                    <button onClick={logout} className="btn-danger">Logout</button>
                </div>
            </div>

            <div className="flex gap-2 mb-4">
                <button
                    className={`btn-sm ${activeTab === 'orders' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('orders')}
                >
                    📦 Orders
                </button>
                <button
                    className={`btn-sm ${activeTab === 'salesmen' ? 'btn-primary' : 'btn-secondary'}`}
                    onClick={() => setActiveTab('salesmen')}
                >
                    👤 Salesmen
                </button>
            </div>

            {activeTab === 'orders' ? (
                <div className="orders-list">
                    {orders.map(order => (
                        <div key={order.id} className="card mb-4" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <h3>{order.order_number}</h3>
                                <p className="text-muted text-sm">{order.customers?.name}</p>
                                <p className="text-xs text-muted">{new Date(order.order_date).toLocaleDateString()}</p>
                            </div>
                            <div className="flex items-center gap-4">
                                <select
                                    className="status-select"
                                    value={order.status || 'Pending'}
                                    onChange={(e) => handleStatusUpdate(order.id, e.target.value)}
                                    style={{
                                        borderColor: order.status === 'Delivered' ? '#10b981' :
                                            order.status === 'Ongoing' ? '#2563eb' : '#d97706'
                                    }}
                                >
                                    <option value="Pending">Pending</option>
                                    <option value="Ongoing">Ongoing</option>
                                    <option value="Delivered">Delivered</option>
                                </select>
                                <button
                                    className="btn-danger btn-sm btn-icon"
                                    onClick={() => handleDeleteClick('order', order.id)}
                                    title="Delete Order"
                                >
                                    🗑️
                                </button>
                            </div>
                        </div>
                    ))}
                    {orders.length === 0 && <p className="text-center text-muted">No orders found.</p>}
                </div>
            ) : (
                <div className="salesmen-section">
                    <div className="card mb-4">
                        <h3>Add New Salesman</h3>
                        <form onSubmit={handleCreateSalesman} className="flex gap-2 mt-2">
                            <input
                                placeholder="Username (User ID)"
                                value={newSalesman.username}
                                onChange={e => setNewSalesman({ ...newSalesman, username: e.target.value })}
                                required
                            />
                            <input
                                placeholder="Password"
                                value={newSalesman.password}
                                onChange={e => setNewSalesman({ ...newSalesman, password: e.target.value })}
                                required
                            />
                            <button type="submit" className="btn-success">Add</button>
                        </form>
                    </div>

                    <div className="salesmen-list">
                        {salesmen.map(salesman => (
                            <div key={salesman.id} className="card mb-2 flex justify-between items-center" style={{ padding: '1rem' }}>
                                <div>
                                    <span className="font-bold">{salesman.username}</span>
                                    <span className="text-muted text-sm ml-2"> (ID: {salesman.id.slice(0, 8)}...)</span>
                                </div>
                                <button
                                    className="btn-danger btn-sm"
                                    onClick={() => handleDeleteClick('salesman', salesman.id)}
                                >
                                    Delete
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Delete Confirmation Modal */}
            {deleteModal.isOpen && (
                <div style={{
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    backgroundColor: 'rgba(0,0,0,0.7)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    zIndex: 1000
                }}>
                    <div className="card" style={{ maxWidth: '400px', width: '90%' }}>
                        <h3>Confirm Deletion</h3>
                        <p className="mt-2 mb-4">
                            Are you sure you want to delete this {deleteModal.type}? This action cannot be undone.
                        </p>
                        <div className="flex justify-between gap-4">
                            <button
                                className="btn-secondary"
                                onClick={() => setDeleteModal({ isOpen: false, type: null, id: null })}
                                style={{ flex: 1 }}
                            >
                                Cancel
                            </button>
                            <button
                                className="btn-danger"
                                onClick={confirmDelete}
                                style={{ flex: 1 }}
                            >
                                Confirm Delete
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {toast && (
                <div className={`toast ${toast.type}`}>
                    {toast.type === 'success' ? '✓' : '✕'} {toast.message}
                </div>
            )}
        </div>
    )
}
