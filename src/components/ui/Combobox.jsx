import React, { useState, useRef, useEffect } from 'react';
import { Check, ChevronsUpDown } from 'lucide-react';

const Combobox = ({ options, value, onChange, placeholder = "Select option..." }) => {
    const [open, setOpen] = useState(false);
    const [search, setSearch] = useState("");
    const ref = useRef(null);

    // Close when clicking outside
    useEffect(() => {
        const handleClickOutside = (event) => {
            if (ref.current && !ref.current.contains(event.target)) {
                setOpen(false);
            }
        };
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const filteredOptions = options.filter(option =>
        option.label.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div className="relative w-full" ref={ref}>
            <button
                type="button"
                role="combobox"
                aria-expanded={open}
                className="w-full flex justify-between items-center bg-gray-50 border border-gray-200 text-gray-900 text-sm rounded-lg p-2.5 hover:bg-gray-100 transition focus:outline-none focus:ring-2 focus:ring-blue-500"
                onClick={() => setOpen(!open)}
            >
                <span className="truncate">
                    {value
                        ? options.find((option) => option.value === value)?.label || value
                        : <span className="text-gray-400">{placeholder}</span>}
                </span>
                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </button>

            {open && (
                <div className="absolute z-10 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                    <div className="sticky top-0 bg-white p-2 border-b border-gray-100">
                        <input
                            type="text"
                            className="w-full text-sm p-2 bg-gray-50 border border-gray-200 rounded focus:outline-none focus:ring-1 focus:ring-blue-500"
                            placeholder="Search..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            autoFocus
                        />
                    </div>
                    <div className="p-1">
                        {filteredOptions.length === 0 ? (
                            <div className="text-sm text-gray-500 p-2 text-center">No results found.</div>
                        ) : (
                            filteredOptions.map((option) => (
                                <button
                                    key={option.value}
                                    className={`w-full text-left px-3 py-2 text-sm rounded hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between transition ${value === option.value ? "bg-blue-50 text-blue-700 font-medium" : "text-gray-700"
                                        }`}
                                    onClick={() => {
                                        onChange(option.value);
                                        setOpen(false);
                                        setSearch("");
                                    }}
                                >
                                    {option.label}
                                    {value === option.value && <Check className="h-4 w-4" />}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Combobox;
