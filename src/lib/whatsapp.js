// Generate WhatsApp URL with pre-filled message
export function generateWhatsAppUrl(phone, message) {
    // Clean phone number - remove spaces, dashes, etc
    let cleanPhone = phone.replace(/[\s\-\(\)]/g, '')

    // Ensure it starts with country code (default to India +91)
    if (!cleanPhone.startsWith('+') && !cleanPhone.startsWith('91')) {
        cleanPhone = '91' + cleanPhone
    }
    cleanPhone = cleanPhone.replace('+', '')

    const encodedMessage = encodeURIComponent(message)
    return `https://wa.me/${cleanPhone}?text=${encodedMessage}`
}

// Generate order message for WhatsApp
export function generateOrderMessage(order, pdfUrl) {
    const itemsList = order.items
        .map(item => `• ${item.item_name} - ${item.quantity} ${item.unit} @ ₹${item.price}`)
        .join('\n')

    return `🧾 *Order: ${order.order_number}*
📅 Date: ${new Date(order.order_date).toLocaleDateString('en-IN')}

*Customer:* ${order.customers?.name || 'N/A'}

*Items:*
${itemsList}

*Total: ₹${order.total_amount.toLocaleString('en-IN')}*

📄 PDF Invoice: ${pdfUrl}

Thank you for your order!
~ Vishwas Sarees`
}

// Open WhatsApp with message
export function sendToWhatsApp(phone, order, pdfUrl) {
    const message = generateOrderMessage(order, pdfUrl)
    const url = generateWhatsAppUrl(phone, message)
    window.open(url, '_blank')
}
