import { useState } from "react";
import type { GuidedField, StepConfig } from "../types";

interface GuidedInputsPanelProps {
  stepConfig: StepConfig;
  guidedInputs: Record<string, unknown>;
  onChange: (field: string, value: unknown) => void;
  onGenerate: () => void;
  isSubmitting?: boolean;
}

const ListInput = ({
  value,
  onChange,
  placeholder,
}: {
  value: unknown;
  onChange: (next: string[]) => void;
  placeholder?: string;
}) => {
  const [draft, setDraft] = useState("");
  const items = Array.isArray(value) ? value.map((item) => String(item)) : [];

  return (
    <div className="list-input">
      <div className="chip-list">
        {items.map((item) => (
          <button
            key={item}
            type="button"
            className="chip"
            onClick={() => onChange(items.filter((candidate) => candidate !== item))}
          >
            {item} x
          </button>
        ))}
      </div>
      <div className="inline-form">
        <input value={draft} placeholder={placeholder} onChange={(e) => setDraft(e.target.value)} />
        <button
          type="button"
          onClick={() => {
            const valueToAdd = draft.trim();
            if (!valueToAdd) {
              return;
            }
            onChange([...items, valueToAdd]);
            setDraft("");
          }}
        >
          Add
        </button>
      </div>
    </div>
  );
};

const PersonaInput = ({
  value,
  onChange,
}: {
  value: unknown;
  onChange: (next: Array<{ name: string; description: string }>) => void;
}) => {
  const personas = Array.isArray(value)
    ? (value as Array<{ name?: string; description?: string }>).map((persona) => ({
        name: persona.name ?? "",
        description: persona.description ?? "",
      }))
    : [];

  const update = (index: number, patch: Partial<{ name: string; description: string }>) => {
    onChange(personas.map((persona, idx) => (idx === index ? { ...persona, ...patch } : persona)));
  };

  return (
    <div className="persona-input">
      {personas.map((persona, idx) => (
        <div key={`persona-${idx}`} className="persona-row">
          <input
            value={persona.name}
            placeholder="Name"
            onChange={(e) => update(idx, { name: e.target.value })}
          />
          <input
            value={persona.description}
            placeholder="Description"
            onChange={(e) => update(idx, { description: e.target.value })}
          />
          <button type="button" onClick={() => onChange(personas.filter((_, pIdx) => pIdx !== idx))}>
            Remove
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...personas, { name: "", description: "" }])}
      >
        Add Persona
      </button>
    </div>
  );
};

const renderField = (
  field: GuidedField,
  value: unknown,
  onChange: (field: string, value: unknown) => void,
) => {
  switch (field.type) {
    case "text":
      return (
        <input
          value={typeof value === "string" ? value : ""}
          placeholder={field.placeholder}
          onChange={(e) => onChange(field.key, e.target.value)}
        />
      );
    case "textarea":
      return (
        <textarea
          value={typeof value === "string" ? value : ""}
          placeholder={field.placeholder}
          rows={4}
          onChange={(e) => onChange(field.key, e.target.value)}
        />
      );
    case "select":
      return (
        <select value={typeof value === "string" ? value : ""} onChange={(e) => onChange(field.key, e.target.value)}>
          <option value="">Select...</option>
          {(field.options ?? []).map((option) => (
            <option key={option} value={option}>
              {option}
            </option>
          ))}
        </select>
      );
    case "checkbox_group": {
      const selected = Array.isArray(value) ? value.map((item) => String(item)) : [];
      return (
        <div className="checkbox-group">
          {(field.options ?? []).map((option) => (
            <label key={option}>
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={(e) => {
                  if (e.target.checked) {
                    onChange(field.key, [...selected, option]);
                  } else {
                    onChange(
                      field.key,
                      selected.filter((item) => item !== option),
                    );
                  }
                }}
              />
              {option}
            </label>
          ))}
        </div>
      );
    }
    case "chips":
    case "bullet_list":
      return (
        <ListInput
          value={value}
          onChange={(next) => onChange(field.key, next)}
          placeholder="Add item"
        />
      );
    case "persona_list":
      return <PersonaInput value={value} onChange={(next) => onChange(field.key, next)} />;
    default:
      return null;
  }
};

export const GuidedInputsPanel = ({
  stepConfig,
  guidedInputs,
  onChange,
  onGenerate,
  isSubmitting = false,
}: GuidedInputsPanelProps) => {
  return (
    <section className="panel">
      <div className="panel-head">
        <h2>Guided Inputs</h2>
      </div>
      <p>{stepConfig.goal}</p>
      <div className="field-list">
        {stepConfig.guidedInputs.map((field) => (
          <label key={field.key}>
            <span>
              {field.label}
              {field.required ? " *" : ""}
            </span>
            {renderField(field, guidedInputs[field.key], onChange)}
          </label>
        ))}
      </div>
      <div className="panel-bottom-action">
        <button type="button" onClick={onGenerate} disabled={isSubmitting}>
          Start Assistant
        </button>
      </div>
    </section>
  );
};
