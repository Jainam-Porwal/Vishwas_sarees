import { useState, useCallback } from 'react'
import { pdf, Document, Page, Text, View, StyleSheet } from '@react-pdf/renderer'
import CustomerSearch from '../components/CustomerSearch'
import ItemSearch from '../components/ItemSearch'
import {
    createCustomer,
    updateCustomer,
    createItem,
    createOrder,
    uploadPdf,
    getPdfUrl,
    getOwnerPhone
} from '../lib/supabase'
import { sendToWhatsApp } from '../lib/whatsapp'
import { useAuth } from '../context/AuthContext'

// PDF Styles
const pdfStyles = StyleSheet.create({
    page: {
        padding: 40,
        fontFamily: 'Helvetica',
        fontSize: 10,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 30,
        borderBottomWidth: 2,
        borderBottomColor: '#6366f1',
        paddingBottom: 15,
    },
    companyName: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#1e293b',
    },
    companyTag: {
        fontSize: 10,
        color: '#64748b',
        marginTop: 4,
    },
    orderInfo: {
        textAlign: 'right',
    },
    orderNumber: {
        fontSize: 14,
        fontWeight: 'bold',
        color: '#6366f1',
    },
    orderDate: {
        fontSize: 10,
        color: '#64748b',
        marginTop: 4,
    },
    section: {
        marginBottom: 20,
    },
    sectionTitle: {
        fontSize: 11,
        fontWeight: 'bold',
        color: '#6366f1',
        marginBottom: 8,
        textTransform: 'uppercase',
    },
    customerInfo: {
        backgroundColor: '#f8fafc',
        padding: 12,
        borderRadius: 4,
    },
    customerName: {
        fontSize: 12,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    customerDetail: {
        fontSize: 9,
        color: '#475569',
        marginBottom: 2,
    },
    table: {
        marginTop: 10,
    },
    tableHeader: {
        flexDirection: 'row',
        backgroundColor: '#6366f1',
        padding: 8,
        color: 'white',
        fontWeight: 'bold',
    },
    tableRow: {
        flexDirection: 'row',
        borderBottomWidth: 1,
        borderBottomColor: '#e2e8f0',
        padding: 8,
    },
    tableRowAlt: {
        backgroundColor: '#f8fafc',
    },
    colSno: { width: '8%' },
    colItem: { width: '37%' },
    colQty: { width: '12%', textAlign: 'center' },
    colUnit: { width: '13%', textAlign: 'center' },
    colPrice: { width: '15%', textAlign: 'right' },
    colAmount: { width: '15%', textAlign: 'right' },
    totalsSection: {
        marginTop: 20,
        alignItems: 'flex-end',
    },
    totalRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        width: 200,
        padding: 6,
    },
    grandTotal: {
        backgroundColor: '#6366f1',
        color: 'white',
        fontWeight: 'bold',
        fontSize: 12,
        borderRadius: 4,
    },
    footer: {
        position: 'absolute',
        bottom: 30,
        left: 40,
        right: 40,
        textAlign: 'center',
        color: '#94a3b8',
        fontSize: 9,
        borderTopWidth: 1,
        borderTopColor: '#e2e8f0',
        paddingTop: 10,
    },
})

// PDF Document Component
function OrderPDF({ order, customer, items }) {
    return (
        <Document>
            <Page size="A4" style={pdfStyles.page}>
                {/* Header */}
                <View style={pdfStyles.header}>
                    <View>
                        <Text style={pdfStyles.companyName}>Vishwas Sarees</Text>
                        <Text style={pdfStyles.companyTag}>Premium Saree Collection</Text>
                    </View>
                    <View style={pdfStyles.orderInfo}>
                        <Text style={pdfStyles.orderNumber}>{order.order_number}</Text>
                        <Text style={pdfStyles.orderDate}>
                            Date: {new Date(order.order_date).toLocaleDateString('en-IN')}
                        </Text>
                    </View>
                </View>

                {/* Customer Section */}
                <View style={pdfStyles.section}>
                    <Text style={pdfStyles.sectionTitle}>Bill To</Text>
                    <View style={pdfStyles.customerInfo}>
                        <Text style={pdfStyles.customerName}>{customer.name}</Text>
                        {customer.gst_number && (
                            <Text style={pdfStyles.customerDetail}>GST: {customer.gst_number}</Text>
                        )}
                        {customer.phone && (
                            <Text style={pdfStyles.customerDetail}>Phone: {customer.phone}</Text>
                        )}
                        {customer.address && (
                            <Text style={pdfStyles.customerDetail}>{customer.address}</Text>
                        )}
                        {customer.broker_name && (
                            <Text style={pdfStyles.customerDetail}>
                                Broker: {customer.broker_name} {customer.broker_phone && `(${customer.broker_phone})`}
                            </Text>
                        )}
                    </View>
                </View>

                {/* Items Table */}
                <View style={pdfStyles.section}>
                    <Text style={pdfStyles.sectionTitle}>Order Items</Text>
                    <View style={pdfStyles.table}>
                        <View style={pdfStyles.tableHeader}>
                            <Text style={pdfStyles.colSno}>#</Text>
                            <Text style={pdfStyles.colItem}>Item</Text>
                            <Text style={pdfStyles.colQty}>Qty</Text>
                            <Text style={pdfStyles.colUnit}>Unit</Text>
                            <Text style={pdfStyles.colPrice}>Price</Text>
                            <Text style={pdfStyles.colAmount}>Amount</Text>
                        </View>
                        {items.map((item, index) => (
                            <View
                                key={index}
                                style={[pdfStyles.tableRow, index % 2 === 1 && pdfStyles.tableRowAlt]}
                            >
                                <Text style={pdfStyles.colSno}>{index + 1}</Text>
                                <Text style={pdfStyles.colItem}>{item.item_name}</Text>
                                <Text style={pdfStyles.colQty}>{item.quantity}</Text>
                                <Text style={pdfStyles.colUnit}>{item.unit}</Text>
                                <Text style={pdfStyles.colPrice}>₹{item.price.toLocaleString('en-IN')}</Text>
                                <Text style={pdfStyles.colAmount}>₹{item.amount.toLocaleString('en-IN')}</Text>
                            </View>
                        ))}
                    </View>
                </View>

                {/* Totals */}
                <View style={pdfStyles.totalsSection}>
                    <View style={[pdfStyles.totalRow, pdfStyles.grandTotal]}>
                        <Text>Grand Total</Text>
                        <Text>₹{order.total_amount.toLocaleString('en-IN')}</Text>
                    </View>
                </View>

                {/* Footer */}
                <View style={pdfStyles.footer}>
                    <Text>Thank you for your business! • Vishwas Sarees</Text>
                </View>
            </Page>
        </Document>
    )
}

const emptyCustomer = {
    id: null,
    name: '',
    gst_number: '',
    phone: '',
    email: '',
    address: '',
    broker_name: '',
    broker_phone: ''
}

export default function NewOrder() {
    const { user } = useAuth()
    const [customer, setCustomer] = useState(emptyCustomer)
    const [items, setItems] = useState([])
    const [notes, setNotes] = useState('')
    const [isSubmitting, setIsSubmitting] = useState(false)
    const [savedOrder, setSavedOrder] = useState(null)
    const [pdfUrl, setPdfUrl] = useState(null)
    const [toast, setToast] = useState(null)

    const showToast = (message, type = 'success') => {
        setToast({ message, type })
        setTimeout(() => setToast(null), 3000)
    }

    const addItem = useCallback((item) => {
        setItems(prev => [...prev, {
            ...item,
            amount: item.quantity * item.price,
            key: Date.now()
        }])
    }, [])

    const updateItem = useCallback((index, field, value) => {
        setItems(prev => {
            const updated = [...prev]
            updated[index] = { ...updated[index], [field]: value }
            updated[index].amount = updated[index].quantity * updated[index].price
            return updated
        })
    }, [])

    const removeItem = useCallback((index) => {
        setItems(prev => prev.filter((_, i) => i !== index))
    }, [])

    const totalAmount = items.reduce((sum, item) => sum + (item.amount || 0), 0)

    const handleSubmit = async (e) => {
        e.preventDefault()

        if (!customer.name || !customer.phone) {
            showToast('Please enter customer name and phone', 'error')
            return
        }

        if (items.length === 0) {
            showToast('Please add at least one item', 'error')
            return
        }

        setIsSubmitting(true)

        try {
            // Save or update customer
            let customerId = customer.id
            if (!customerId) {
                const newCustomer = await createCustomer({
                    name: customer.name,
                    gst_number: customer.gst_number || null,
                    phone: customer.phone,
                    email: customer.email || null,
                    address: customer.address || null,
                    broker_name: customer.broker_name || null,
                    broker_phone: customer.broker_phone || null
                })
                customerId = newCustomer.id
            } else {
                await updateCustomer(customerId, {
                    name: customer.name,
                    gst_number: customer.gst_number || null,
                    phone: customer.phone,
                    email: customer.email || null,
                    address: customer.address || null,
                    broker_name: customer.broker_name || null,
                    broker_phone: customer.broker_phone || null
                })
            }

            // Save new items to catalog
            for (const item of items) {
                if (!item.item_id) {
                    try {
                        await createItem({
                            name: item.item_name,
                            unit: item.unit,
                            default_price: item.price
                        })
                    } catch (err) {
                        // Item might already exist, ignore
                    }
                }
            }

            // Create order
            const orderData = {
                customer_id: customerId,
                order_date: new Date().toISOString().split('T')[0],
                total_amount: totalAmount,
                notes: notes || null,
                salesman_id: user?.role === 'salesman' ? user.id : null
            }

            const orderItems = items.map(item => ({
                item_id: item.item_id || null,
                item_name: item.item_name,
                quantity: parseFloat(item.quantity) || 0,
                unit: item.unit,
                price: parseFloat(item.price) || 0,
                amount: parseFloat(item.amount) || 0
            }))

            const order = await createOrder(orderData, orderItems)

            // Generate PDF
            const fullOrder = {
                ...order,
                items: orderItems
            }

            const pdfBlob = await pdf(
                <OrderPDF order={fullOrder} customer={customer} items={orderItems} />
            ).toBlob()

            // Upload PDF to Supabase
            const pdfPath = await uploadPdf(order.id, pdfBlob, order.order_date)
            const url = getPdfUrl(pdfPath)

            // Save state for WhatsApp sharing
            setSavedOrder({ ...fullOrder, customers: customer })
            setPdfUrl(url)

            showToast(`Order ${order.order_number} created successfully!`)

        } catch (error) {
            console.error('Error creating order:', error)
            showToast('Failed to create order: ' + error.message, 'error')
        } finally {
            setIsSubmitting(false)
        }
    }

    const handleWhatsApp = async (type) => {
        if (!savedOrder || !pdfUrl) return

        let phone = ''
        if (type === 'customer') {
            phone = customer.phone
        } else if (type === 'broker') {
            phone = customer.broker_phone
        } else if (type === 'owner') {
            phone = await getOwnerPhone() || ''
        }

        if (!phone) {
            showToast(`No ${type} phone number available`, 'error')
            return
        }

        sendToWhatsApp(phone, savedOrder, pdfUrl)
    }

    const resetForm = () => {
        setCustomer(emptyCustomer)
        setItems([])
        setNotes('')
        setSavedOrder(null)
        setPdfUrl(null)
    }

    return (
        <div className="animate-fade-in">
            <h1 className="page-title">📝 New Order</h1>

            <form onSubmit={handleSubmit} className="order-form">
                {/* Customer Section */}
                <CustomerSearch customer={customer} onChange={setCustomer} />

                {/* Items Section */}
                <div className="form-section">
                    <h3 className="section-title">📦 Order Items</h3>

                    <ItemSearch onSelect={addItem} />

                    {items.length > 0 ? (
                        <>
                            <table className="items-table">
                                <thead>
                                    <tr>
                                        <th>#</th>
                                        <th>Item Name</th>
                                        <th>Qty</th>
                                        <th>Unit</th>
                                        <th>Price (₹)</th>
                                        <th>Amount</th>
                                        <th></th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {items.map((item, index) => (
                                        <tr key={item.key || index}>
                                            <td>{index + 1}</td>
                                            <td className="item-name-cell">
                                                <input
                                                    type="text"
                                                    value={item.item_name}
                                                    onChange={(e) => updateItem(index, 'item_name', e.target.value)}
                                                />
                                            </td>
                                            <td className="number-cell">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={item.quantity}
                                                    onChange={(e) => updateItem(index, 'quantity', parseFloat(e.target.value) || 0)}
                                                />
                                            </td>
                                            <td className="number-cell">
                                                <select
                                                    value={item.unit}
                                                    onChange={(e) => updateItem(index, 'unit', e.target.value)}
                                                >
                                                    <option value="pieces">Pieces</option>
                                                    <option value="meters">Meters</option>
                                                    <option value="sets">Sets</option>
                                                    <option value="box">Box</option>
                                                </select>
                                            </td>
                                            <td className="number-cell">
                                                <input
                                                    type="number"
                                                    min="0"
                                                    step="0.01"
                                                    value={item.price}
                                                    onChange={(e) => updateItem(index, 'price', parseFloat(e.target.value) || 0)}
                                                />
                                            </td>
                                            <td className="amount-cell">
                                                ₹{(item.amount || 0).toLocaleString('en-IN')}
                                            </td>
                                            <td className="action-cell">
                                                <button
                                                    type="button"
                                                    className="btn-danger btn-icon btn-sm"
                                                    onClick={() => removeItem(index)}
                                                >
                                                    ✕
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>

                            <div className="order-totals">
                                <div className="totals-box">
                                    <div className="total-row grand-total">
                                        <span>Grand Total</span>
                                        <span>₹{totalAmount.toLocaleString('en-IN')}</span>
                                    </div>
                                </div>
                            </div>
                        </>
                    ) : (
                        <div className="empty-state">
                            <div className="empty-state-icon">📦</div>
                            <p>No items added yet. Search and add items above.</p>
                        </div>
                    )}
                </div>

                {/* Notes Section */}
                <div className="form-section">
                    <h3 className="section-title">📝 Notes</h3>
                    <textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Any additional notes for this order..."
                        rows={3}
                    />
                </div>

                {/* Actions */}
                <div className="form-actions">
                    {savedOrder ? (
                        <>
                            <button
                                type="button"
                                className="btn-whatsapp"
                                onClick={() => handleWhatsApp('customer')}
                            >
                                📱 Send to Customer
                            </button>
                            {customer.broker_phone && (
                                <button
                                    type="button"
                                    className="btn-whatsapp"
                                    onClick={() => handleWhatsApp('broker')}
                                >
                                    📱 Send to Broker
                                </button>
                            )}
                            <button
                                type="button"
                                className="btn-whatsapp"
                                onClick={() => handleWhatsApp('owner')}
                            >
                                📱 Send to Owner
                            </button>
                            {pdfUrl && (
                                <a
                                    href={pdfUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="btn-secondary"
                                    style={{ textDecoration: 'none' }}
                                >
                                    📄 View PDF
                                </a>
                            )}
                            <button
                                type="button"
                                className="btn-primary"
                                onClick={resetForm}
                            >
                                ➕ New Order
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                className="btn-secondary"
                                onClick={resetForm}
                            >
                                Clear Form
                            </button>
                            <button
                                type="submit"
                                className="btn-primary"
                                disabled={isSubmitting || items.length === 0}
                            >
                                {isSubmitting ? (
                                    <>
                                        <span className="spinner" style={{ width: 16, height: 16 }}></span>
                                        Creating...
                                    </>
                                ) : (
                                    '✓ Create Order'
                                )}
                            </button>
                        </>
                    )}
                </div>
            </form>

            {/* Toast */}
            {toast && (
                <div className={`toast ${toast.type}`}>
                    {toast.type === 'success' ? '✓' : '✕'} {toast.message}
                </div>
            )}
        </div>
    )
}
