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
  return (
    <details className="demo-panel">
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
            if (isScenarioId(event.target.value)) onChange(event.target.value);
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
          onClick={() => onChange('original')}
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
