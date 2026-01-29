import { useState, useEffect, useRef } from 'react'
import { searchCustomers } from '../lib/supabase'

export default function CustomerSearch({ customer, onChange }) {
    const [query, setQuery] = useState('')
    const [suggestions, setSuggestions] = useState([])
    const [showDropdown, setShowDropdown] = useState(false)
    const [isLoading, setIsLoading] = useState(false)
    const wrapperRef = useRef(null)
    const debounceRef = useRef(null)

    // Close dropdown when clicking outside
    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowDropdown(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    // Debounced search
    const handleSearch = (value, field) => {
        onChange({ ...customer, [field]: value })

        if (field === 'name' || field === 'gst_number') {
            setQuery(value)

            if (debounceRef.current) clearTimeout(debounceRef.current)

            debounceRef.current = setTimeout(async () => {
                if (value.length >= 2) {
                    setIsLoading(true)
                    const results = await searchCustomers(value)
                    setSuggestions(results)
                    setShowDropdown(results.length > 0)
                    setIsLoading(false)
                } else {
                    setSuggestions([])
                    setShowDropdown(false)
                }
            }, 300)
        }
    }

    const selectCustomer = (selected) => {
        onChange({
            id: selected.id,
            name: selected.name || '',
            gst_number: selected.gst_number || '',
            phone: selected.phone || '',
            email: selected.email || '',
            address: selected.address || '',
            broker_name: selected.broker_name || '',
            broker_phone: selected.broker_phone || ''
        })
        setShowDropdown(false)
    }

    const clearCustomer = () => {
        onChange({
            id: null,
            name: '',
            gst_number: '',
            phone: '',
            email: '',
            address: '',
            broker_name: '',
            broker_phone: ''
        })
    }

    return (
        <div className="form-section">
            <h3 className="section-title">👤 Customer Details</h3>

            <div className="form-grid">
                {/* Customer Name with Autocomplete */}
                <div className="form-group" ref={wrapperRef}>
                    <label>Customer Name *</label>
                    <div className="autocomplete-wrapper">
                        <input
                            type="text"
                            value={customer.name}
                            onChange={(e) => handleSearch(e.target.value, 'name')}
                            onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                            placeholder="Search or enter new customer..."
                            required
                        />
                        {showDropdown && (
                            <div className="autocomplete-dropdown">
                                {suggestions.map((c) => (
                                    <div
                                        key={c.id}
                                        className="autocomplete-item"
                                        onClick={() => selectCustomer(c)}
                                    >
                                        <div className="autocomplete-item-title">{c.name}</div>
                                        <div className="autocomplete-item-subtitle">
                                            {c.gst_number && `GST: ${c.gst_number}`}
                                            {c.phone && ` • ${c.phone}`}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* GST Number with Autocomplete */}
                <div className="form-group">
                    <label>GST Number</label>
                    <div className="autocomplete-wrapper">
                        <input
                            type="text"
                            value={customer.gst_number || ''}
                            onChange={(e) => handleSearch(e.target.value, 'gst_number')}
                            placeholder="Enter GST number..."
                        />
                    </div>
                </div>

                {/* Phone */}
                <div className="form-group">
                    <label>Phone *</label>
                    <input
                        type="tel"
                        value={customer.phone || ''}
                        onChange={(e) => onChange({ ...customer, phone: e.target.value })}
                        placeholder="Customer phone number..."
                        required
                    />
                </div>

                {/* Email */}
                <div className="form-group">
                    <label>Email</label>
                    <input
                        type="email"
                        value={customer.email || ''}
                        onChange={(e) => onChange({ ...customer, email: e.target.value })}
                        placeholder="customer@email.com"
                    />
                </div>

                {/* Address */}
                <div className="form-group full-width">
                    <label>Address</label>
                    <textarea
                        value={customer.address || ''}
                        onChange={(e) => onChange({ ...customer, address: e.target.value })}
                        placeholder="Full address..."
                        rows={2}
                    />
                </div>

                {/* Broker Name */}
                <div className="form-group">
                    <label>Broker Name</label>
                    <input
                        type="text"
                        value={customer.broker_name || ''}
                        onChange={(e) => onChange({ ...customer, broker_name: e.target.value })}
                        placeholder="Broker name..."
                    />
                </div>

                {/* Broker Phone */}
                <div className="form-group">
                    <label>Broker Phone</label>
                    <input
                        type="tel"
                        value={customer.broker_phone || ''}
                        onChange={(e) => onChange({ ...customer, broker_phone: e.target.value })}
                        placeholder="Broker phone..."
                    />
                </div>
            </div>

            {customer.id && (
                <div className="mt-2">
                    <button type="button" className="btn-secondary btn-sm" onClick={clearCustomer}>
                        ✕ Clear & New Customer
                    </button>
                </div>
            )}
        </div>
    )
}
