import type { SaleReceipt } from "../../../api";
import { Icon } from "../../../components/atoms/Icon";
import { ReceiptCard } from "../components/ReceiptCard";

export function StrukView({
  receipt,
  onNewSale,
}: {
  receipt: SaleReceipt | null;
  onNewSale?: () => void;
}) {
  if (!receipt) {
    return (
      <section className="panel">
        <div className="mx-auto max-w-sm py-8 text-center">
          <span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-light-secondary-container text-light-primary">
            <Icon className="size-5" name="receipt" />
          </span>
          <h3 className="mt-4 text-title-lg text-light-on-surface">Belum ada struk</h3>
          <p className="mt-2 text-sm leading-6 text-light-on-surface-variant">
            Simpan transaksi terlebih dahulu; struk terbaru akan tampil di sini dan siap dicetak.
          </p>
        </div>
      </section>
    );
  }

  return <ReceiptCard onNewSale={onNewSale} receipt={receipt} />;
}
