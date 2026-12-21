import React, { useId } from "react";

const materials = [
  ["#ffeeac", "#dc8548", "#6c2b21", "#953c21", "#311329"],
  ["#fff", "#a8cfea", "#424c90", "#596292", "#1c203c"],
  ["#fff9a7", "#ffb212", "#893218", "#a34581", "#310c53"],
  ["#fff4ff", "#cc76ff", "#521f9c", "#5349de", "#140f47"],
  ["#fff8b6", "#ffaf31", "#a33e19", "#107d91", "#1d1036"],
];

export function Chest({ tier = 0, open = false }) {
  const uid = "box" + useId().replace(/\W/g, "");
  const [glow, metal, shade, lid, wood] = materials[tier];
  const gradient = (key) => "url(#" + uid + key + ")";
  const gold = gradient("m"),
    body = gradient("b");
  return (
    <svg
      viewBox="0 0 220 202"
      className={"treasure" + (open ? " unlocked" : "")}
      aria-hidden="true"
    >
      <defs>
        {Object.entries({
          m: [glow, metal, glow, metal, shade],
          b: [lid, wood, lid, wood],
          j: [glow, metal, shade],
        }).map(([k, colors]) => (
          <linearGradient
            key={k}
            id={uid + k}
            x1={0}
            x2={k === "b" ? 0 : 0.35}
            y2="1"
          >
            {colors.map((c, i) => (
              <stop key={i} offset={i / (colors.length - 1)} stopColor={c} />
            ))}
          </linearGradient>
        ))}
      </defs>
      <g strokeLinejoin="round">
        <ellipse
          cx="110"
          cy="177"
          rx="88"
          ry="13"
          fill="#060517"
          opacity=".54"
        />
        {[29, 148].map((x) => (
          <rect
            key={x}
            x={x}
            y="160"
            width="43"
            height="19"
            rx="7"
            fill={gold}
          />
        ))}
        <path
          d="M22 100L198 100 191 161Q190 171 182 171H38Q28 171 27 161Z"
          fill={body}
          stroke={shade}
          strokeWidth="6"
        />
        <path
          d="M28 105L36 159H184L192 105"
          fill="none"
          stroke={gold}
          strokeWidth="12"
        />
        <path
          d="M24 111L52 136 55 161H37ZM196 111L168 136 165 161H183Z"
          fill={gold}
        />
        <path
          d="M61 122L85 140M65 135L77 144M159 122L135 140M155 135L143 144"
          stroke={metal}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path d="M23 104H197L175 83H42Z" fill={open ? glow : wood} />
        <g className="lid">
          <path
            d="M22 103L26 69Q30 46 58 45H162Q190 46 194 69L198 103Z"
            fill={body}
            stroke={gold}
            strokeWidth="9"
          />
          <path
            d="M39 79Q45 57 62 57H156Q178 57 181 79"
            fill="none"
            stroke={glow}
            strokeWidth="3"
            opacity=".43"
          />
          <path
            d="M41 102L51 46H65L58 102ZM179 102L169 46H155L162 102Z"
            fill={gold}
          />
          <path
            d="M21 97H199V108H21Z"
            stroke={shade}
            strokeWidth="3"
            fill={gold}
          />
          {[51, 169].map((x) => (
            <circle key={x} cx={x} cy="84" r="4" fill={shade} stroke={glow} />
          ))}
          <path
            d={
              [
                "M89 87L110 70 131 87",
                "M80 80L110 62 140 80 110 75Z",
                "M78 80L72 58 96 65 110 38 124 65 148 58 142 80Z",
                "M74 76L47 20 93 47 110 17 127 47 173 20 146 76Z",
                "M76 85L42 61 19 15 73 42 79 21 110 51 142 21 147 42 201 15 177 61 144 85Z",
              ][tier]
            }
            fill={gold}
            stroke={shade}
            strokeWidth="3"
          />
          {tier > 1 && (
            <path
              d="M110 32L129 55 110 82 91 55Z"
              fill={lid}
              stroke={glow}
              strokeWidth="3"
            />
          )}
        </g>
        <path
          d="M76 100L86 85H134L144 100 137 129 110 148 83 129Z"
          fill={gold}
          stroke={shade}
          strokeWidth="4"
        />
        <path
          d="M87 104L96 95H124L133 104 128 124 110 137 92 124Z"
          fill={wood}
          stroke={glow}
          strokeWidth="2"
        />
        <path d="M110 96L126 112 110 132 94 112Z" fill={gradient("j")} />
        <path d="M110 96L110 115 94 112Z" fill="white" opacity=".78" />
        {[
          [-7, 0],
          [143, -13],
          [28, 77],
        ].map(([x, y], i) => (
          <path
            key={i}
            transform={"translate(" + (x + 42) + " " + (y + 59) + ")"}
            fill="#fff"
            d="M0 -12L2 -2 9 0 2 2 0 12 -2 2 -9 0 -2 -2Z"
          />
        ))}
      </g>
    </svg>
  );
}
