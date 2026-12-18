import type { CatalogSpec } from "@/lib/catalog/types";

/** The specification table of the product page (FR-021): label and value per row. */
export default function ProductSpecs({ specs }: { specs: CatalogSpec[] }) {
  if (specs.length === 0) return null;
  return (
    <section aria-labelledby="specifikacija">
      <h2 id="specifikacija" className="mb-3 text-lg font-semibold text-foreground">
        Specifikacija
      </h2>
      <table className="w-full border-collapse text-sm">
        <tbody>
          {specs.map((spec, index) => (
            <tr key={`${spec.label}-${index}`} className="border-b border-border last:border-b-0">
              <th scope="row" className="w-2/5 py-2 pr-4 text-left align-top font-medium text-muted-foreground">
                {spec.label}
              </th>
              <td className="py-2 align-top text-foreground">{spec.value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
