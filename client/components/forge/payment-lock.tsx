export function PaymentLock() {
  return (
    <svg className="package" viewBox="0 0 360 214" aria-hidden="true">
      <defs>
        <pattern
          id="pay-dots"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1.4" cy="1.4" r="1" fill="#130e09" />
        </pattern>
      </defs>
      <g fill="#ff650c">
        <path d="m14 95 100-26 6 6zm48 5 79-20v6zm-40 47 141-32 2 6zm27 8 60-14 3 4zM85 178l90-22 4 3Z" />
      </g>
      <g fill="#fff3da">
        <path d="M43 116l86-21 1 4zM26 126l43-10v3zM65 167l58-14v4Z" />
      </g>
      <g className="carton">
        <g
          transform="rotate(-12 184 111)"
          strokeLinejoin="round"
          strokeLinecap="round"
        >
          <path
            d="M138 75V60C138-5 235-5 235 60V75H249V102L266 106L265 151L243 180L227 190L207 181H122L114 172V75Z"
            fill="#fff8ed"
            stroke="#fff8ed"
            strokeWidth="13"
          />
          <path
            d="M139 80V59C139-4 233-4 233 59V83H210V60C210 29 162 29 162 60V84Z"
            stroke="#100e0b"
            strokeWidth="5"
            fill="#f9f2e7"
          />
          <path
            d="M210 71V59C210 28 162 28 162 59V71H210"
            fill="#16100d"
            stroke="#0e0b0a"
            strokeWidth="3"
          />
          <path
            d="M146 62C144 15 205 6 224 45C211 2 134 8 139 66Z"
            fill="#100e0b"
          />
          <path
            d="M217 70V58Q217 40 201 33M156 71V61"
            fill="none"
            stroke="#100e0b"
            strokeWidth="3"
          />
          <path
            d="M115 74H247L254 82V169L244 179H123L114 170Z"
            fill="#130f0a"
            stroke="#130f0a"
            strokeWidth="5"
          />
          <path
            d="M114 73H246V168H114Z"
            fill="#ff6a10"
            stroke="#110e0b"
            strokeWidth="5"
          />
          <path
            d="M120 157V80H237"
            stroke="#ffbd63"
            strokeWidth="3"
            fill="none"
          />
          <path d="M150 165L243 91V165Z" fill="url(#pay-dots)" opacity=".53" />
          <g fill="#120f0b">
            <path d="M158 99H220L205 114H163L145 122ZM157 121H201L188 136H169L158 154H140Z" />
            <path d="M128 89h8v3h-8zm99 0h8v3h-8zm-99 65h8v3h-8z" />
          </g>
          <g transform="rotate(20 233 149)">
            <path
              d="M232 105 270 117V145Q270 170 232 189Q194 170 194 145V117Z"
              fill="#fff8ed"
              stroke="#fff8ed"
              strokeWidth="16"
            />
            <path
              d="M232 105 270 117V145Q270 170 232 189Q194 170 194 145V117Z"
              fill="#15120e"
              stroke="#15120e"
              strokeWidth="4"
            />
            <path
              d="M232 112 262 122V144Q262 165 232 180Q202 165 202 144V122Z"
              fill="none"
              stroke="#ff670d"
              strokeWidth="3"
            />
            <path
              d="m215 144 11 11 24-26"
              fill="none"
              stroke="#fffaea"
              strokeWidth="8"
            />
          </g>
        </g>
      </g>
      <g fill="#fff8e9">
        <path
          className="shine"
          d="M96 20 100 36 115 40 100 44 96 61 92 44 76 40 92 36Z"
        />
        <path
          className="shine s2"
          d="M298 105 302 118 315 122 302 126 298 139 294 126 281 122 294 118Z"
        />
        <path d="M108 164 111 174 120 177 111 180 108 190 105 180 96 177 105 174Z" />
      </g>
      <path
        d="M266 53 299 21 292 45 321 38 277 81 286 57Z"
        fill="#ff630e"
        stroke="#fff4df"
        strokeWidth="3.4"
        strokeLinejoin="round"
      />
      <g stroke="#ff660c" strokeLinecap="round" strokeWidth="4">
        <path d="m243 33 7-21m5 30 13-14m30 55 22-9M67 62l9 8m-9 0 9-8M282 162l8 10m-10-1 12-8" />
      </g>
    </svg>
  );
}
