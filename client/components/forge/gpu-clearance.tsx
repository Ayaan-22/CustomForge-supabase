"use client";
import { useState } from "react";
import { gpuLengthMm } from "@/lib/compatibility";
import { clearanceMessage } from "@/lib/product-detail";
import type { Product } from "@/lib/types";

export function GpuClearance({ product }: { product: Product }) {
  const length = gpuLengthMm(product);
  const [result, setResult] = useState("");
  return (
    <>
      <div className="fitpic">
        <svg
          viewBox="0 0 410 188"
          role="img"
          aria-label="Graphics card length illustration"
          fill="none"
          stroke="#211c18"
          strokeWidth="2"
        >
          <defs>
            <path
              id="cf-fin"
              d="M-4-10Q-9-30 6-41Q20-38 21-32Q8-32 6-10Z"
              fill="#bfb2a0"
              strokeWidth="1.4"
            />
            <g id="cf-fan">
              <circle r="49" fill="#e1d6c6" />
              <circle r="44" />
              <use href="#cf-fin" />
              <use href="#cf-fin" transform="rotate(40)" />
              <use href="#cf-fin" transform="rotate(80)" />
              <use href="#cf-fin" transform="rotate(120)" />
              <use href="#cf-fin" transform="rotate(160)" />
              <use href="#cf-fin" transform="rotate(200)" />
              <use href="#cf-fin" transform="rotate(240)" />
              <use href="#cf-fin" transform="rotate(280)" />
              <use href="#cf-fin" transform="rotate(320)" />
              <circle r="13" fill="#fbf5eb" />
              <circle r="4" fill="#211c18" />
            </g>
          </defs>
          <path
            d="M22 8H6V4H27V142H22ZM26 14L45 7H359L381 29V98L362 120H46L26 106Z"
            fill="#fbf5eb"
          />
          <path d="M34 23H14V43H34M34 57H14V77H34M34 85H14V105H34M50 120V130H92V120M98 120V130H193V120" />
          <path
            d="M35 44L55 15H354L375 39V89L350 112H60L35 93Z"
            fill="#c9baa4"
          />
          <path d="M108 8H252L244 14H100Z" fill="#ff600c" />
          <use href="#cf-fan" x="95" y="64" />
          <use href="#cf-fan" x="205" y="64" />
          <use href="#cf-fan" x="315" y="64" />
          <path
            d="M23 148V176M381 125V176M23 163H153M253 163H381M35 157L23 163L35 169M369 157L381 163L369 169"
            stroke="#b83b00"
          />
          <text
            x="203"
            y="169"
            textAnchor="middle"
            fontSize="19"
            fontWeight="740"
            stroke="none"
            fill="#211c18"
          >
            {length ? length + " mm" : "Length"}
          </text>
        </svg>
      </div>
      <p>
        {length
          ? "Check the GPU clearance listed for your case."
          : "Card length isn’t listed. Enter the manufacturer’s card length and your case clearance."}{" "}
        Subtract any space taken up by front fans or a radiator.
      </p>
      <form
        onChange={() => setResult("")}
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          setResult(
            clearanceMessage(
              length || Number(data.get("length")),
              Number(data.get("space")),
            ),
          );
        }}
      >
        {!length && (
          <label>
            Card length (mm)
            <input
              name="length"
              type="number"
              min="0.01"
              step="0.01"
              inputMode="decimal"
              required
              placeholder="e.g. 300"
            />
          </label>
        )}
        <label>
          Available length (mm)
          <input
            name="space"
            type="number"
            min="0.01"
            step="0.01"
            required
            inputMode="decimal"
            placeholder="e.g. 340"
          />
        </label>
        <button type="submit" className="black">
          Check fit
        </button>
      </form>
      <output aria-live="polite">{result}</output>
    </>
  );
}
