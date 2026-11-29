import React from "react";
import { AdminPageSkeleton } from "@/components/admin/AdminSkeleton";

export default function AdminLoading() {
  return <AdminPageSkeleton variant="overview" showHeader={true} />;
}

