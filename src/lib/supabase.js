import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://vqpcylsagfldizlgjogv.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZxcGN5bHNhZ2ZsZGl6bGdqb2d2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkwNTIzNTksImV4cCI6MjA4NDYyODM1OX0.j5EeXEkjV1jrIHVRyyglRwa-KQnEh5qblhzsmM8BLTU'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Customer functions
export async function searchCustomers(query) {
    if (!query || query.length < 2) return []

    const { data, error } = await supabase
        .from('customers')
        .select('*')
        .or(`name.ilike.%${query}%,gst_number.ilike.%${query}%`)
        .limit(5)

    if (error) {
        console.error('Error searching customers:', error)
        return []
    }
    return data || []
}

export async function createCustomer(customer) {
    const { data, error } = await supabase
        .from('customers')
        .insert([customer])
        .select()
        .single()

    if (error) throw error
    return data
}

export async function updateCustomer(id, customer) {
    const { data, error } = await supabase
        .from('customers')
        .update(customer)
        .eq('id', id)
        .select()
        .single()

    if (error) throw error
    return data
}

// Item functions
export async function searchItems(query) {
    if (!query || query.length < 2) return []

    const { data, error } = await supabase
        .from('items')
        .select('*')
        .ilike('name', `%${query}%`)
        .limit(10)

    if (error) {
        console.error('Error searching items:', error)
        return []
    }
    return data || []
}

export async function createItem(item) {
    const { data, error } = await supabase
        .from('items')
        .insert([item])
        .select()
        .single()

    if (error) throw error
    return data
}

// Order functions
export async function generateOrderNumber() {
    const { data, error } = await supabase
        .rpc('generate_order_number')

    if (error) throw error
    return data
}

export async function createOrder(order, orderItems) {
    // Generate order number
    const orderNumber = await generateOrderNumber()

    // Create order
    const { data: orderData, error: orderError } = await supabase
        .from('orders')
        .insert([{ ...order, order_number: orderNumber }])
        .select()
        .single()

    if (orderError) throw orderError

    // Create order items
    const itemsWithOrderId = orderItems.map(item => ({
        ...item,
        order_id: orderData.id
    }))

    const { error: itemsError } = await supabase
        .from('order_items')
        .insert(itemsWithOrderId)

    if (itemsError) throw itemsError

    return orderData
}

export async function updateOrderPdfPath(orderId, pdfPath) {
    const { error } = await supabase
        .from('orders')
        .update({ pdf_path: pdfPath })
        .eq('id', orderId)

    if (error) throw error
}

export async function getOrders(limit = 50, salesmanId = null) {
    let query = supabase
        .from('orders')
        .select(`
      *,
      customers (name, phone, broker_name, broker_phone)
    `)
        .order('created_at', { ascending: false })
        .limit(limit)

    if (salesmanId) {
        query = query.eq('salesman_id', salesmanId)
    }

    const { data, error } = await query

    if (error) throw error
    return data || []
}

export async function getOrderWithItems(orderId) {
    const { data: order, error: orderError } = await supabase
        .from('orders')
        .select(`
      *,
      customers (*)
    `)
        .eq('id', orderId)
        .single()

    if (orderError) throw orderError

    const { data: items, error: itemsError } = await supabase
        .from('order_items')
        .select('*')
        .eq('order_id', orderId)

    if (itemsError) throw itemsError

    return { ...order, items: items || [] }
}

// Storage functions
export async function uploadPdf(orderId, pdfBlob, orderDate) {
    const date = new Date(orderDate)
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')

    const path = `${year}/${month}/${day}/${orderId}.pdf`

    const { error } = await supabase.storage
        .from('orders')
        .upload(path, pdfBlob, {
            contentType: 'application/pdf',
            upsert: true
        })

    if (error) throw error

    // Update order with PDF path
    await updateOrderPdfPath(orderId, path)

    return path
}

export function getPdfUrl(pdfPath) {
    const { data } = supabase.storage
        .from('orders')
        .getPublicUrl(pdfPath)

    return data.publicUrl
}

// Settings functions
export async function getSetting(key) {
    const { data, error } = await supabase
        .from('settings')
        .select('value')
        .eq('key', key)
        .single()

    if (error) return null
    return data?.value
}

export async function getOwnerPhone() {
    return await getSetting('owner_phone')
}

// Salesman functions
export async function getSalesmen() {
    const { data, error } = await supabase
        .from('salesmen')
        .select('*')
        .order('username')

    if (error) throw error
    return data || []
}

export async function createSalesman(username, password) {
    const { data: existingUser } = await supabase
        .from('salesmen')
        .select('id')
        .eq('username', username)
        .single()

    if (existingUser) {
        throw new Error('Username already exists')
    }

    const { data, error } = await supabase
        .from('salesmen')
        .insert([{ username, password }])
        .select()
        .single()

    if (error) throw error
    return data
}

export async function deleteSalesman(id) {
    const { error } = await supabase
        .from('salesmen')
        .delete()
        .eq('id', id)

    if (error) throw error
}

export async function loginSalesman(username, password) {
    const { data, error } = await supabase
        .from('salesmen')
        .select('*')
        .eq('username', username)
        .eq('password', password) // Note: Plaintext matching as per prototype request
        .single()

    if (error) return null
    return data
}

// Admin Order functions
export async function deleteOrder(orderId) {
    // First delete related items (cascade should handle this typically, but manual for safety if no cascade)
    await supabase.from('order_items').delete().eq('order_id', orderId)

    // Delete the order
    const { error } = await supabase
        .from('orders')
        .delete()
        .eq('id', orderId)

    if (error) throw error
}

export async function updateOrderStatus(orderId, status) {
    const { error } = await supabase
        .from('orders')
        .update({ status })
        .eq('id', orderId)

    if (error) throw error
}
