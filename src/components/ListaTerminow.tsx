import { useEffect, useMemo, useState } from 'react';
import { getAll, save, type Termin } from '../lib/store';
import { szczegolyUrl } from '../lib/format';
import SzczegolyTerminu, { CofnijUsuniecie } from './SzczegolyTerminu';
import TerminCard from './TerminCard';

// Lista z filtrem po przedmiocie. Szeroki ekran: lista + szczegóły obok (praktyka 4),
// wąski: karta prowadzi do osobnego ekranu /termin?id=. Stan trzymamy w adresie (?przedmiot=&id=).
export default function ListaTerminow() {
  const [wersja, ustawWersje] = useState(0); // zmiana wymusza ponowny odczyt po usunięciu/cofnięciu
  const [usuniety, ustawUsuniety] = useState<Termin>();
  const wszystkie = useMemo(getAll, [wersja]);
  const przedmioty = useMemo(
    () => [...new Set(wszystkie.map((t) => t.przedmiot))].sort((a, b) => a.localeCompare(b, 'pl')),
    [wszystkie],
  );
  const [parametry, ustawParametry] = useState(() => new URLSearchParams(location.search));
  const [szerokiEkran, ustawSzerokiEkran] = useState(() => matchMedia('(min-width: 48rem)').matches);
  const filtr = parametry.get('przedmiot') ?? '';
  const wybranyId = parametry.get('id') ?? '';

  useEffect(() => {
    const uklad = matchMedia('(min-width: 48rem)');
    function odczytajAdres() {
      ustawParametry(new URLSearchParams(location.search));
    }
    function zmienUklad(event: MediaQueryListEvent) {
      ustawSzerokiEkran(event.matches);
    }
    window.addEventListener('popstate', odczytajAdres);
    uklad.addEventListener('change', zmienUklad);
    return () => {
      window.removeEventListener('popstate', odczytajAdres);
      uklad.removeEventListener('change', zmienUklad);
    };
  }, []);

  const widoczne = filtr ? wszystkie.filter((t) => t.przedmiot === filtr) : wszystkie;
  const wybrany = widoczne.find((t) => t.id === wybranyId) ?? widoczne[0];

  function zapiszAdres(przedmiot: string, id: string) {
    const p = new URLSearchParams();
    if (przedmiot) p.set('przedmiot', przedmiot);
    if (id) p.set('id', id);
    if (p.toString() === parametry.toString()) return;
    history.pushState(null, '', p.size ? `?${p}` : location.pathname);
    ustawParametry(p);
  }
  function zmienFiltr(p: string) {
    zapiszAdres(p, '');
  }
  function wybierz(id: string) {
    zapiszAdres(filtr, id);
  }

  return (
    <>
      {usuniety && (
        <CofnijUsuniecie
          usuniety={usuniety}
          onCofnij={() => { save(usuniety); ustawUsuniety(undefined); ustawWersje((w) => w + 1); }}
        />
      )}
      {parametry.get('zapisano') === '1' && wszystkie.some(t => t.id === wybranyId) && <p role="status" className="karta">Termin zapisany.</p>}
      <div className="filtr filtr--pigulki" role="group" aria-label="Filtr przedmiotu">
        {['', ...przedmioty].map((p) => (
          <button key={p} type="button" className="pigulka" aria-pressed={filtr === p} onClick={() => zmienFiltr(p)}>
            {p || 'Wszystkie'}
          </button>
        ))}
      </div>
      <div className="filtr filtr--lista">
        <label htmlFor="przedmiot">Przedmiot</label>
        <select id="przedmiot" value={filtr} onChange={(e) => zmienFiltr(e.target.value)}>
          <option value="">Wszystkie</option>
          {przedmioty.map((p) => <option key={p}>{p}</option>)}
        </select>
      </div>

      <p className="licznik-wynikow" aria-live="polite">Terminów: {widoczne.length}</p>

      <div className="dwa-panele">
        <ul className="lista">
          {widoczne.map((t) => (
            <li key={t.id}><TerminCard termin={t} wybrany={szerokiEkran && t.id === wybrany?.id} onWybierz={szerokiEkran ? wybierz : undefined} /></li>
          ))}
        </ul>
        {wybrany && (
          <aside className="panel-szczegolow karta" aria-label="Szczegóły wybranego terminu">
            <p className="sr-only" role="status">Wybrany termin: {wybrany.przedmiot}, {wybrany.data}, {wybrany.godzina}</p>
            <SzczegolyTerminu termin={wybrany} poziom={2} onUsun={(t) => { ustawUsuniety(t); ustawWersje((w) => w + 1); }} />
            <a className="link-akcji" href={szczegolyUrl(wybrany.id)}>Otwórz szczegóły ›</a>
          </aside>
        )}
      </div>
    </>
  );
}
