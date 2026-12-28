import React from "react";

export function BullOption({ checked, onChange }) {
  const Wrapper = onChange ? "label" : "div";
  return (
    <Wrapper className="bullOption">
      <svg width="42" height="42" viewBox="0 0 48 48" aria-hidden="true">
        <circle
          cx="24"
          cy="24"
          r="22"
          fill="#14111e"
          stroke="currentColor"
          strokeDasharray="2 3"
        />
        <circle cx="24" cy="24" r="17" fill="currentColor" />
        <circle
          cx="24"
          cy="24"
          r="9"
          fill={checked ? "currentColor" : "#6e37d5"}
        />
        {checked && (
          <text
            x="24"
            y="30"
            textAnchor="middle"
            fill="#182207"
            fontWeight="900"
            fontSize="16"
          >
            50
          </text>
        )}
      </svg>
      <span>
        <strong>Bull à 50 points</strong>
        <small>
          {onChange
            ? "Tout le centre vaut 50, même en finition double."
            : "Tu peux finir sur le cœur ou l’anneau extérieur."}
        </small>
      </span>
      {onChange && (
        <input
          type="checkbox"
          aria-label="Bull à 50 points"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
        />
      )}
    </Wrapper>
  );
}
