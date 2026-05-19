import React, { useState, useEffect, useRef } from 'react';
import { Search, ChevronDown, User } from 'lucide-react';

const DropdownSearch = ({ 
  options = [], 
  placeholder = "Select an option...", 
  searchPlaceholder = "Type to search...", 
  onSelect, 
  valueKey = "id", 
  labelKey = "name",
  defaultValue = ""
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedItem, setSelectedItem] = useState(null);
  const containerRef = useRef(null);

  useEffect(() => {
    if (defaultValue) {
      const found = options.find(opt => String(opt[valueKey]) === String(defaultValue));
      if (found) setSelectedItem(found);
    } else {
      setSelectedItem(null);
    }
  }, [defaultValue, options, valueKey]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filteredOptions = options.filter(opt => {
    const label = String(opt[labelKey] || '').toLowerCase();
    return label.includes(searchTerm.toLowerCase());
  });

  const handleSelect = (item) => {
    setSelectedItem(item);
    setIsOpen(false);
    setSearchTerm("");
    if (onSelect) onSelect(item[valueKey]);
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between glass-input rounded-xl px-4 py-3 text-left text-sm hover:border-indigo-400 transition-colors"
      >
        <span className="flex items-center gap-2 truncate">
          <User className="w-4 h-4 text-indigo-500 shrink-0" />
          {selectedItem ? selectedItem[labelKey] : <span className="text-slate-400">{placeholder}</span>}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200">
          <div className="p-2 border-b border-slate-100 flex items-center gap-2 bg-slate-50">
            <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent border-none text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-0 py-1"
            />
          </div>
          <ul className="max-h-56 overflow-y-auto py-1">
            {filteredOptions.length > 0 ? (
              filteredOptions.map((opt) => (
                <li key={String(opt[valueKey])}>
                  <button
                    type="button"
                    onClick={() => handleSelect(opt)}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-indigo-50 hover:text-indigo-700 flex items-center justify-between transition-colors ${
                      selectedItem && String(selectedItem[valueKey]) === String(opt[valueKey])
                        ? 'bg-indigo-50 text-indigo-700 font-semibold'
                        : 'text-slate-700'
                    }`}
                  >
                    <span>{opt[labelKey]}</span>
                  </button>
                </li>
              ))
            ) : (
              <li className="px-4 py-3 text-sm text-slate-400 text-center">No matches found</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
};

export default DropdownSearch;
