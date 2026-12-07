import { Suspense } from "react";
import { TransactionDetailView } from "@/components/admin/TransactionDetailView";
import { LoadingState } from "@/components/admin/parts";

export default function AdminTransactionDetailPage({ params }: PageProps<"/admin/transaksi/[orderId]">) {
  return (
    <Suspense fallback={<LoadingState />}>
      {params.then(({ orderId }) => (
        <TransactionDetailView key={orderId} orderId={decodeURIComponent(orderId)} />
      ))}
    </Suspense>
  );
}
