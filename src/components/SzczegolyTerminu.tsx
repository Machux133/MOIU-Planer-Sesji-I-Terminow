import { useEffect, useRef, useState } from 'react';
import { daysUntil, getById, remove, save, type Termin } from '../lib/store';
import { url } from '../lib/url';
import { PRZYPOMNIENIE_NAZWA, czyPilny, dniTekst, formatData } from '../lib/format';
import TypBadge from './TypBadge';

/** Szczegóły jednego terminu. `poziom` 1 na osobnym ekranie, 2 w panelu obok listy. */
export default function SzczegolyTerminu({ termin: t, poziom = 1, onUsun }: { termin?: Termin; poziom?: 1 | 2; onUsun?: (usuniety: Termin) => void }) {
  const Naglowek = poziom === 1 ? 'h1' : 'h2';
  if (!t) return <Naglowek>Nie znaleziono terminu</Naglowek>;

  const wiersze: [string, string][] = [
    ['Sala', t.sala || 'brak'],
    ['Zakres materiału', t.zakres || 'brak'],
    ['Notatki', t.notatki || 'brak'],
    ['Przypomnienie', PRZYPOMNIENIE_NAZWA[t.przypomnienie] ?? 'brak'],
  ];
  return (
    <article className="szczegoly">
      <Naglowek className="szczegoly__tytul">{t.przedmiot}</Naglowek>
      <TypBadge typ={t.typ} />
      <p className={`szczegoly__kiedy${czyPilny(t) ? ' szczegoly__kiedy--pilny' : ''}`}>
        <strong><time dateTime={`${t.data}T${t.godzina}`}>{formatData(t.data)}, {t.godzina}</time></strong>
        <span>{czyPilny(t) && 'Pilny · '}{dniTekst(daysUntil(t.data))}</span>
      </p>
      <dl className="szczegoly__dane">
        {wiersze.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd className={v === 'brak' ? 'brak' : undefined}>{v}</dd>
          </div>
        ))}
      </dl>
      <div className="szczegoly__akcje">
        <a className="przycisk przycisk--glowny" href={`${url('/dodaj')}?id=${encodeURIComponent(t.id)}`}>Edytuj termin</a>
        <button type="button" className="przycisk" onClick={() => { const usuniety = remove(t.id); if (usuniety) onUsun?.(usuniety); }}>Usuń termin</button>
      </div>
    </article>
  );
}

/** Komunikat po usunięciu z przyciskiem „Cofnij” (praktyka 7: czynność nieodwracalna jest zabezpieczona). */
export function CofnijUsuniecie({ usuniety, onCofnij }: { usuniety: Termin; onCofnij: () => void }) {
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => ref.current?.focus(), [usuniety]); // przycisk „Usuń” zniknął, więc oddajemy fokus tutaj
  return (
    <p role="status" className="karta">
      Usunięto termin: {usuniety.przedmiot}, {usuniety.data}.{' '}
      <button ref={ref} type="button" className="przycisk" onClick={onCofnij}>Cofnij</button>
    </p>
  );
}

/** Wersja dla /termin?id=…: czyta id z adresu. */
export function SzczegolyZAdresu() {
  const [t, setT] = useState<Termin | undefined | null>(null);
  const [usuniety, setUsuniety] = useState<Termin>();
  useEffect(() => {
    const znaleziony = getById(new URLSearchParams(location.search).get('id') ?? '');
    setT(znaleziony);
    if (znaleziony) document.title = `${znaleziony.przedmiot} · Planer sesji`;
  }, []);
  if (usuniety) return <CofnijUsuniecie usuniety={usuniety} onCofnij={() => { setT(save(usuniety)); setUsuniety(undefined); }} />;
  return t === null ? null : <SzczegolyTerminu termin={t} onUsun={setUsuniety} />;
}
