import { useState, useEffect, useRef } from 'react'
import { searchItems } from '../lib/supabase'

export default function ItemSearch({ onSelect }) {
    const [query, setQuery] = useState('')
    const [suggestions, setSuggestions] = useState([])
    const [showDropdown, setShowDropdown] = useState(false)
    const wrapperRef = useRef(null)
    const debounceRef = useRef(null)

    useEffect(() => {
        function handleClickOutside(event) {
            if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
                setShowDropdown(false)
            }
        }
        document.addEventListener('mousedown', handleClickOutside)
        return () => document.removeEventListener('mousedown', handleClickOutside)
    }, [])

    const handleSearch = (value) => {
        setQuery(value)

        if (debounceRef.current) clearTimeout(debounceRef.current)

        debounceRef.current = setTimeout(async () => {
            if (value.length >= 2) {
                const results = await searchItems(value)
                setSuggestions(results)
                setShowDropdown(results.length > 0)
            } else {
                setSuggestions([])
                setShowDropdown(false)
            }
        }, 300)
    }

    const selectItem = (item) => {
        onSelect({
            item_id: item.id,
            item_name: item.name,
            unit: item.unit || 'pieces',
            price: item.default_price || 0,
            quantity: 1
        })
        setQuery('')
        setSuggestions([])
        setShowDropdown(false)
    }

    const addCustomItem = () => {
        if (query.trim()) {
            onSelect({
                item_id: null,
                item_name: query.trim(),
                unit: 'pieces',
                price: 0,
                quantity: 1
            })
            setQuery('')
        }
    }

    return (
        <div className="autocomplete-wrapper" ref={wrapperRef} style={{ marginBottom: '1rem' }}>
            <div className="flex gap-2">
                <input
                    type="text"
                    value={query}
                    onChange={(e) => handleSearch(e.target.value)}
                    onFocus={() => suggestions.length > 0 && setShowDropdown(true)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addCustomItem())}
                    placeholder="🔍 Search or type item name..."
                    style={{ flex: 1 }}
                />
                <button
                    type="button"
                    className="btn-primary btn-sm"
                    onClick={addCustomItem}
                    disabled={!query.trim()}
                >
                    + Add
                </button>
            </div>

            {showDropdown && (
                <div className="autocomplete-dropdown">
                    {suggestions.map((item) => (
                        <div
                            key={item.id}
                            className="autocomplete-item"
                            onClick={() => selectItem(item)}
                        >
                            <div className="autocomplete-item-title">{item.name}</div>
                            <div className="autocomplete-item-subtitle">
                                {item.unit && `Unit: ${item.unit}`}
                                {item.default_price && ` • ₹${item.default_price}`}
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    )
}
