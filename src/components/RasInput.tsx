'use client';

import { useId, useReducer, useRef, useState } from 'react';
import { RAS_SCHEIDING } from '@/lib/nest';

type Props = {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur?: () => void;
  rassen: string[];
  placeholder?: string;
  maxLength?: number;
  required?: boolean;
  id?: string;
};

/** Het stukje tekst waar de cursor nu in typt: alles na het laatste scheidingsteken vóór de cursor. */
function huidigSegment(waarde: string, cursor: number) {
  const voor = waarde.slice(0, cursor);
  const delen = voor.split(RAS_SCHEIDING);
  const tekst = delen[delen.length - 1];
  return { tekst, start: cursor - tekst.length, eind: cursor };
}

/**
 * Tekstveld voor een ras met een suggestielijst die ook meedenkt bij een kruising: typ je
 * “Maine Coon/Rag”, dan blijft “Ragdoll” nog gewoon als suggestie verschijnen voor dat tweede
 * stukje. Een gewone HTML-datalist kan dat niet, omdat die altijd de hele veldwaarde vergelijkt
 * met de suggesties in plaats van het stukje waar je op dat moment in typt.
 */
export default function RasInput({ value, onChange, onBlur, rassen, placeholder, maxLength, required, id }: Props) {
  const [open, setOpen] = useState(false);
  const [actief, setActief] = useState(0);
  const [, forceUpdate] = useReducer((n: number) => n + 1, 0);
  const ref = useRef<HTMLInputElement>(null);
  const genId = useId();
  const veldId = id ?? genId;

  const cursor = ref.current?.selectionStart ?? value.length;
  const segment = huidigSegment(value, cursor);
  const zoek = segment.tekst.trim().toLowerCase();
  const suggesties = zoek
    ? rassen.filter((r) => r.toLowerCase().includes(zoek) && r.toLowerCase() !== zoek).slice(0, 8)
    : [];

  function kies(ras: string) {
    const nieuw = value.slice(0, segment.start) + ras + value.slice(segment.eind);
    const nieuweCursor = segment.start + ras.length;
    onChange({ target: { value: nieuw } } as React.ChangeEvent<HTMLInputElement>);
    setOpen(false);
    requestAnimationFrame(() => {
      ref.current?.setSelectionRange(nieuweCursor, nieuweCursor);
      ref.current?.focus();
    });
  }

  return (
    <div className="ras-input">
      <input
        ref={ref}
        id={veldId}
        type="text"
        value={value}
        onChange={(e) => {
          onChange(e);
          setOpen(true);
          setActief(0);
        }}
        onSelect={forceUpdate}
        onKeyDown={(e) => {
          if (!open || !suggesties.length) return;
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActief((i) => (i + 1) % suggesties.length);
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActief((i) => (i - 1 + suggesties.length) % suggesties.length);
          } else if (e.key === 'Enter') {
            e.preventDefault();
            kies(suggesties[actief]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => {
          // Klein uitstel: anders verdwijnt de lijst al vóórdat een klik op een suggestie aankomt.
          setTimeout(() => setOpen(false), 150);
          onBlur?.();
        }}
        placeholder={placeholder}
        maxLength={maxLength}
        required={required}
        autoComplete="off"
        role="combobox"
        aria-expanded={open && suggesties.length > 0}
        aria-autocomplete="list"
        aria-controls={`${veldId}-lijst`}
      />
      {open && suggesties.length > 0 && (
        <ul className="ras-suggesties" role="listbox" id={`${veldId}-lijst`}>
          {suggesties.map((r, i) => (
            <li key={r} role="option" aria-selected={i === actief}>
              <button
                type="button"
                className={i === actief ? 'actief' : ''}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => kies(r)}
              >
                {r}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
