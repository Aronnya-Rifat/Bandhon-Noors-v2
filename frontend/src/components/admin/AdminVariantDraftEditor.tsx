"use client";

export interface WebsiteVariantDraft {
  key: string;
  id?: number;
  code: string;
  color: string;
  size: string;
  stock: string;
  threshold: string;
  additionalPrice: string;
}

interface Props {
  variants: WebsiteVariantDraft[];
  onChange: (variants: WebsiteVariantDraft[]) => void;
  disabled?: boolean;
}

const fields = [
  { key: "code", label: "Variant code", placeholder: "Generated automatically" },
  { key: "color", label: "Color" },
  { key: "size", label: "Size" },
  { key: "stock", label: "Stock", step: "1" },
  { key: "threshold", label: "Low-stock threshold", step: "1" },
  { key: "additionalPrice", label: "Additional price", step: "0.01" },
] as const;

export default function AdminVariantDraftEditor({
  variants,
  onChange,
  disabled = false,
}: Props) {
  function addVariant() {
    onChange([
      ...variants,
      {
        key: crypto.randomUUID(),
        code: "",
        color: "",
        size: "",
        stock: "0",
        threshold: "5",
        additionalPrice: "",
      },
    ]);
  }

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Product variants</h2>
          <p className="text-sm text-gray-600">
            Variant changes are applied when you save the product.
          </p>
        </div>

        <button
          type="button"
          disabled={disabled}
          onClick={addVariant}
          className="rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          Add variant
        </button>
      </div>

      <div className="mt-4 space-y-3">
        {variants.map((variant, index) => (
          <fieldset
            key={variant.key}
            disabled={disabled}
            className="rounded-xl border border-gray-200 p-4"
          >
            <legend className="px-1 text-sm font-semibold">Variant {index + 1}</legend>

            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {fields.map((field) => {
                const numeric = "step" in field;

                return (
                  <label key={field.key} className="grid gap-1 text-sm">
                    {field.label}
                    <input
                      type={numeric ? "number" : "text"}
                      step={numeric ? field.step : undefined}
                      min={numeric && field.key !== "additionalPrice" ? 0 : undefined}
                      maxLength={field.key === "code" ? 100 : numeric ? undefined : 50}
                      placeholder={"placeholder" in field ? field.placeholder : undefined}
                      value={variant[field.key]}
                      onChange={(event) => {
                        const value = event.target.value;

                        onChange(
                          variants.map((item) =>
                            item.key === variant.key
                              ? { ...item, [field.key]: value }
                              : item,
                          ),
                        );
                      }}
                      className="min-w-0 rounded-lg border border-gray-300 px-3 py-2"
                    />
                  </label>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onChange(variants.filter((item) => item.key !== variant.key))}
              className="mt-3 text-sm font-medium text-red-700"
            >
              Remove variant
            </button>
          </fieldset>
        ))}
      </div>
    </section>
  );
}
