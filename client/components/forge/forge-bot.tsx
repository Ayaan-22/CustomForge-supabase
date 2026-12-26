import { useId } from "react";

export function ForgeBot({ sad = false }: { sad?: boolean }) {
  // The launch dialog and a recovery page can share the screen.
  const prefix = useId();
  return (
    <svg
      className="forge-bot"
      viewBox="0 0 500 405"
      fill="none"
      aria-hidden="true"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <pattern
          id={prefix + "dots"}
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="2" cy="2" r="1.3" fill="#160e09" />
        </pattern>
        <pattern
          id={prefix + "screen"}
          width="4"
          height="5"
          patternUnits="userSpaceOnUse"
        >
          <path
            d="M0 0H4"
            stroke="#ffd294"
            strokeOpacity=".16"
            strokeWidth="1.5"
          />
        </pattern>
      </defs>
      <g fill="currentColor">
        <path d="M64 247 177 149 33 217 297 51 268 86 467 24 364 130 473 86 394 201 480 159 341 312 383 266 240 378 248 339 68 394 160 302 16 362 102 265 16 303Z" />
        <path d="M115 156 241 64 156 137ZM454 125 490 93 467 122ZM11 325 77 285 47 317ZM252 365 363 302 291 355Z" />
        <path
          fill={"url(#" + prefix + "dots)"}
          d="M45 297 258 128 454 51 335 209 69 377 151 296Z"
        />
      </g>
      <g className="floaty">
        <g transform="rotate(-10 250 185)" stroke="#110f0d" strokeWidth="6">
          <path
            d="M347 265Q443 294 435 226C429 171 366 206 404 252Q441 297 460 239"
            stroke="#fff5df"
            strokeWidth="16"
          />
          <path
            d="M347 265Q443 294 435 226C429 171 366 206 404 252Q441 297 460 239"
            strokeWidth="9"
          />
          <g transform="translate(465 224) rotate(25)">
            <path d="M-8 -8V-24M8 -8V-24" stroke="#fff5df" strokeWidth="13" />
            <path d="M-8 -8V-24M8 -8V-24" />
            <path
              d="M-19 -10H19V8L8 22H-8L-19 8Z"
              stroke="#fff5df"
              strokeWidth="13"
              fill="#fff5df"
            />
            <path d="M-19 -10H19V8L8 22H-8L-19 8Z" fill="#ff751b" />
            <path d="M-10 0H10M-7 8H6" strokeWidth="4" />
          </g>
          <path
            d="M114 111Q115 87 139 84L327 81Q340 81 351 90L389 121Q398 128 397 148L391 278Q390 288 381 293L343 311 335 326H146L144 311 119 306Q105 302 106 279Z"
            stroke="#fff6e8"
            strokeWidth="21"
            fill="#fff6e8"
          />
          <path d="M142 301V324H334L343 305Z" fill="#160e08" />
          <path
            d="M288 83 327 81Q340 81 351 90L389 121Q398 128 397 148L391 278Q390 288 381 293L337 309H270Z"
            fill="#bc3905"
          />
          <path
            d="M319 85 375 150L370 276 345 305 317 306Z"
            fill={"url(#" + prefix + "dots)"}
            stroke="none"
          />
          <path
            d="M114 111Q115 87 139 84L315 81Q343 81 344 112L338 285Q337 309 317 311L129 308Q105 306 106 279Z"
            fill="#ff650d"
          />
          <path
            d="M116 259 124 113Q126 95 145 95L309 90"
            stroke="#ffb752"
            strokeWidth="7"
          />
          <path
            d="M111 280Q115 296 140 296L309 298Q326 298 331 276V291Q331 305 315 306L127 303Q112 302 111 280"
            fill="#db4505"
            stroke="none"
          />
          <path
            d="M137 124Q140 111 158 109Q223 101 301 106Q320 108 321 126L316 232Q315 250 296 253Q213 262 149 253Q129 251 130 232Z"
            fill="#a73608"
          />
          <path
            d="M147 131Q149 120 164 118Q226 111 295 116Q309 117 310 133L305 227Q304 241 289 243Q217 252 156 243Q139 241 140 226Z"
            fill="#191815"
          />
          <path
            d="M154 155 156 138Q157 129 170 128L206 125"
            stroke="#665b4f"
            strokeWidth="4"
          />
          <path
            d="M158 209 263 119H287L148 231ZM245 243 305 187 304 214 273 241Z"
            fill="#fff"
            opacity=".04"
            stroke="none"
          />
          {sad ? (
            <g className="upset" stroke="#ff8330" strokeWidth="10">
              <path d="M175 161 198 184M198 161 175 184M247 161 270 184M270 161 247 184" />
              <path d="M202 216v-7h39v7" strokeWidth="8" />
            </g>
          ) : (
            <g className="friendly" stroke="none" fill="#ffe6b4">
              <g className="eyes">
                <path d="M176 156h6v-5h13v5h5v32h-5v5h-13v-5h-6ZM246 156h6v-5h13v5h5v32h-5v5h-13v-5h-6Z" />
              </g>
              <path d="M199 203h9v8h29v-8h9v10h-8v7h-31v-7h-8Z" />
              <path fill="#ff6411" d="M162 201h19v6h-19ZM264 201h18v6h-18Z" />
            </g>
          )}
          <path
            d="M147 131Q149 120 164 118Q226 111 295 116Q309 117 310 133L305 227Q304 241 289 243Q217 252 156 243Q139 241 140 226Z"
            fill={"url(#" + prefix + "screen)"}
            stroke="none"
          />
          <path
            d="M354 142 351 206M364 149 361 207M374 156 371 207M384 163 381 207"
            strokeWidth="5"
          />
          <path d="M136 271h90v11h-90Z" fill="#211e16" strokeWidth="3" />
          <circle cx="302" cy="278" r="11" fill="#ffdf94" strokeWidth="5" />
          <circle cx="271" cy="278" r="5" fill="#17120f" />
          <path d="M160 313h139" stroke="#a23b07" strokeWidth="5" />
          <g transform="rotate(11 206 338)">
            <path
              d="M113 304 308 301 344 333 341 355 73 361 72 340Z"
              stroke="#fff6e8"
              fill="#fff6e8"
              strokeWidth="20"
            />
            <path
              d="M113 304 308 301 344 333 341 355 73 361 72 340Z"
              fill="#e94f05"
            />
            <path
              d="M113 304 308 301 344 335 72 341Z"
              fill="#ff8a32"
              strokeWidth="5"
            />
            <path
              d="M116 310 301 307 322 329 94 334Z"
              fill="#161413"
              stroke="none"
            />
            <path
              d="M116 314 301 311M108 322 310 319M102 330 316 326"
              stroke="#ffe6bc"
              strokeWidth="4"
              strokeDasharray="11 5"
            />
            <path d="M154 329 241 328" stroke="#ffe6bc" strokeWidth="5" />
          </g>
        </g>
      </g>
      <g className="sparks" stroke="currentColor" strokeWidth="6">
        <path d="M98 112 60 82M113 91 97 51M136 84 139 56M65 131 49 127M356 341 362 363M377 330 407 351M389 309 420 313" />
        <path
          fill="#fff7db"
          stroke="#15120f"
          strokeWidth="4"
          d="M65 193 73 216 94 221 73 229 68 253 59 230 37 224 59 216ZM404 109 411 126 427 130 412 136 408 155 400 138 384 133 400 128ZM195 48 199 61 212 64 201 69 197 81 192 70 181 66 192 61Z"
        />
      </g>
    </svg>
  );
}
