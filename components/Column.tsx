import { Item } from "@/types/page";
import { ColumnDef } from "@tanstack/react-table";

export const Column: ColumnDef<Item>[] = [
  { accessorKey: "id", header: "ID" },
  { accessorKey: "name", header: "Name" },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ getValue }) => new Date(String(getValue())).toLocaleString(),
  },
];
