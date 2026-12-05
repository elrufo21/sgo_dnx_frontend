import { useEffect, useMemo, useState, type ReactNode, type RefObject } from "react";
import SearchInput from "@/components/inputs/SearchInput";
import { SaleProductCatalog } from "@/app/sales/components/SaleProductCatalog";
import { indexProductCatalog, searchProductCatalog } from "@/app/sales/helpers/productCatalogSearch";
import type { SaleRow } from "@/app/sales/helpers/saleRows";
import type { Product } from "@/app/products/types/product";

type SaleProductBrowserProps = {
  products: Product[];
  rows: SaleRow[];
  loading: boolean;
  disabled: boolean;
  lockedQuantityCodes?: Set<string>;
  keyByProductId?: boolean;
  quantityOnly?: boolean;
  autoFocus: boolean;
  visible: boolean;
  searchRef: RefObject<HTMLInputElement | null>;
  searchAside?: ReactNode;
  onShowProducts: () => void;
  onShowDetail: () => void;
  onFocusDetailQuantity: () => void;
  onQuantityChange: (product: Product, value: string) => void;
};

export function SaleProductBrowser({
  visible,
  searchRef,
  searchAside,
  onShowProducts,
  onShowDetail,
  onFocusDetailQuantity,
  autoFocus,
  ...catalogProps
}: SaleProductBrowserProps) {
  // Keep typing local so each keystroke does not rerender the sale/payment form.
  const [search, setSearch] = useState("");
  const productIndex = useMemo(
    () => indexProductCatalog(catalogProps.products),
    [catalogProps.products],
  );
  useEffect(() => {
    if (!visible) setSearch("");
  }, [visible]);

  return (
    <>
      <div className={catalogProps.quantityOnly ? "flex flex-wrap items-center gap-2" : "flex flex-wrap items-center gap-2 border-b border-slate-100 px-4 py-3"}>
        <div className="min-w-0 flex-1">
          <SearchInput
            ref={searchRef}
            autoFocus={autoFocus}
            aria-label="Buscar producto por código o nombre"
            placeholder="Buscar producto por código o nombre"
            value={search}
            disabled={catalogProps.disabled}
            onKeyDown={(event) => {
              if (event.key !== "Enter" && event.key !== "ArrowDown") return;
              if (!search.trim() && !visible) {
                event.preventDefault();
                onFocusDetailQuantity();
                return;
              }
              const firstMatch = searchProductCatalog(productIndex, search)[0];
              if (!firstMatch) return;

              event.preventDefault();
              if (!visible) onShowProducts();
              requestAnimationFrame(() => {
                const quantityInput = Array.from(
                  document.querySelectorAll<HTMLInputElement>(
                    '[data-nav-group="sale-product-catalog"]',
                  ),
                ).find(
                  (input) =>
                    input.getAttribute("aria-label") ===
                      `Cantidad de ${firstMatch.codigo}` &&
                    input.getClientRects().length > 0,
                );
                quantityInput?.focus();
              });
            }}
            onChange={(event) => {
              const value = event.currentTarget.value;
              setSearch(value);
              if (value.trim() && !visible) onShowProducts();
              else if (!value.trim() && visible) onShowDetail();
            }}
            onClear={() => {
              setSearch("");
              if (visible) onShowDetail();
              searchRef.current?.focus();
            }}
          />
        </div>
        {searchAside ? <div className="shrink-0 desktop:hidden">{searchAside}</div> : null}
      </div>
      <div
        id="sale-catalog-panel"
        role="region"
        aria-label="Productos"
        hidden={!visible}
      >
        <SaleProductCatalog {...catalogProps} search={search} />
      </div>
    </>
  );
}
