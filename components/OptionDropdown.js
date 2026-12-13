'use client';

import { useEffect, useRef, useState } from 'react';
import { formatPrice, variantPrice } from '@/lib/products';

// "Select Panel Type" style dropdown. Each option is listed with its price,
// and its add-ons are listed underneath with their extra price.
// Picking an add-on line picks that option with that add-on included.
export default function OptionDropdown({ product, variants, accessoriesFor, value, onChange, placeholder }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => {
      if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false);
    };
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const chosen = variants.find((v) => v.id === value.variantId) || null;
  const chosenAcc = chosen ? accessoriesFor(chosen).find((a) => a.id === value.accessoryId) || null : null;
  const total = chosen ? variantPrice(product, chosen) + (chosenAcc ? chosenAcc.price_cents : 0) : 0;

  function pick(variantId, accessoryId) {
    onChange({ variantId, accessoryId });
    setOpen(false);
  }

  return (
    <div className="dropdown" ref={boxRef}>
      <button
        type="button"
        className={open ? 'dropdown-field open' : 'dropdown-field'}
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        {chosen ? (
          <span className="dropdown-value">
            {chosen.name}
            {chosenAcc ? ` + ${chosenAcc.name}` : ''} — {formatPrice(total)}
          </span>
        ) : (
          <span className="dropdown-placeholder">{placeholder}</span>
        )}
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {open && (
        <div className="dropdown-menu" role="listbox">
          {variants.map((v) => {
            const adds = accessoriesFor(v);
            const optSelected = value.variantId === v.id && !value.accessoryId;
            return (
              <div key={v.id} className="dropdown-group">
                <button
                  type="button"
                  role="option"
                  aria-selected={optSelected}
                  className={optSelected ? 'dropdown-opt selected' : 'dropdown-opt'}
                  onClick={() => pick(v.id, null)}
                >
                  <span>{v.name}</span>
                  <span className="dropdown-opt-price">{formatPrice(variantPrice(product, v))}</span>
                </button>
                {adds.map((a) => {
                  const accSelected = value.variantId === v.id && value.accessoryId === a.id;
                  return (
                    <button
                      key={a.id}
                      type="button"
                      role="option"
                      aria-selected={accSelected}
                      className={accSelected ? 'dropdown-add selected' : 'dropdown-add'}
                      onClick={() => pick(v.id, a.id)}
                    >
                      <span>+ {a.name}</span>
                      <span className="dropdown-add-price">+{formatPrice(a.price_cents)}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
