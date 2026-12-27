import type { Metadata } from "next";
import { OperatorAddBatchClient } from "@/components/dashboard/OperatorAddBatchClient";

export const metadata: Metadata = { title: "Add batch" };

export default function AddBatchPage() {
  return <OperatorAddBatchClient />;
}
