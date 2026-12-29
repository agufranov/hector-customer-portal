import { useEffect, useRef } from 'react';
import { SlidersHorizontal, ChevronDown, ArrowRight } from 'lucide-react';
import { isScenarioId, scenarios } from '../domain/order';
import type { ScenarioId } from '../domain/order';

export function DemoPanel({
  scenario,
  onChange,
}: {
  scenario: ScenarioId;
  onChange: (value: ScenarioId) => void;
}) {
  const panel = useRef<HTMLDetailsElement>(null);
  function closePanel(restoreFocus: boolean) {
    if (!panel.current?.open) return;
    panel.current.open = false;
    if (restoreFocus) panel.current.querySelector('summary')?.focus();
  }
  function selectScenario(value: ScenarioId) {
    onChange(value);
    closePanel(true);
  }
  useEffect(() => {
    const onOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) closePanel(false);
    };
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') closePanel(true);
    };
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('keydown', onEscape);
    return () => {
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('keydown', onEscape);
    };
  }, []);
  return (
    <details className="demo-panel" ref={panel}>
      <summary>
        <SlidersHorizontal size={14} aria-hidden="true" /> Демо-сценарии{' '}
        <ChevronDown size={13} aria-hidden="true" />
      </summary>
      <div className="demo-content">
        <label htmlFor="scenario">Состояние заявки</label>
        <select
          id="scenario"
          value={scenario}
          onChange={(event) => {
            if (isScenarioId(event.target.value)) selectScenario(event.target.value);
          }}
        >
          {scenarios.map((item) => (
            <option value={item.id} key={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <p>{scenarios.find((item) => item.id === scenario)?.description}</p>
        <button
          className="text-button"
          onClick={() => selectScenario('original')}
          disabled={scenario === 'original'}
        >
          Вернуться к исходным данным <ArrowRight size={14} aria-hidden="true" />
        </button>
        <span className="demo-footnote">
          Переключение показывает работу интерфейса и не меняет реальные данные.
        </span>
      </div>
    </details>
  );
}
