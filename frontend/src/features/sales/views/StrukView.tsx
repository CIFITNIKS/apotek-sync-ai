import type { SaleReceipt } from "../../../api";
import { ReceiptCard } from "../components/ReceiptCard";

export function StrukView({ receipt, onNewSale }: { receipt: SaleReceipt | null; onNewSale?: () => void }) {
  if (!receipt) {
    return (
      <section className="panel">
        <h3 className="panel-title">Belum ada struk</h3>
        <p className="mt-2 text-sm text-light-on-surface-variant">
          Simpan transaksi terlebih dahulu; struk terbaru akan tampil di sini.
        </p>
      </section>
    );
  }

  return <ReceiptCard onNewSale={onNewSale} receipt={receipt} />;
}
