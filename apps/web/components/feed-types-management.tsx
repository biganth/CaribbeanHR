"use client"

import * as React from "react"
import {
  type ColumnDef,
  type ColumnFiltersState,
  type SortingState,
  type VisibilityState,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from "@tanstack/react-table"
import {
  ArrowUpDown,
  ChevronDown,
  MoreHorizontal,
  Plus,
  Search,
  Package,
  AlertTriangle,
  DollarSign,
  BarChart3,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

export type FeedType = {
  id: string
  feedTypeCode: string
  name: string
  category: "starter" | "grower" | "finisher" | "layer" | "breeder" | "organic"
  description: string
  unitPrice: number
  unit: string
  stockLevel: number
  minStock: number
  status: "active" | "inactive" | "discontinued"
  protein: number
  energy: number
  fiber: number
  lastUpdated: string
}

const data: FeedType[] = [
  {
    id: "1",
    feedTypeCode: "SF-PREM-001",
    name: "Starter Feed Premium",
    category: "starter",
    description: "High-protein starter feed for chicks 0-6 weeks",
    unitPrice: 25.5,
    unit: "25kg bag",
    stockLevel: 2500,
    minStock: 500,
    status: "active",
    protein: 22.0,
    energy: 2900,
    fiber: 4.0,
    lastUpdated: "2024-01-15",
  },
  {
    id: "2",
    feedTypeCode: "LF-STD-002",
    name: "Layer Feed Standard",
    category: "layer",
    description: "Complete nutrition for laying hens",
    unitPrice: 22.0,
    unit: "25kg bag",
    stockLevel: 3200,
    minStock: 800,
    status: "active",
    protein: 16.5,
    energy: 2750,
    fiber: 5.5,
    lastUpdated: "2024-01-14",
  },
  {
    id: "3",
    feedTypeCode: "BF-HE-003",
    name: "Broiler Feed High Energy",
    category: "finisher",
    description: "High-energy feed for broiler finishing",
    unitPrice: 28.75,
    unit: "25kg bag",
    stockLevel: 1800,
    minStock: 400,
    status: "active",
    protein: 20.0,
    energy: 3100,
    fiber: 3.5,
    lastUpdated: "2024-01-16",
  },
  {
    id: "4",
    feedTypeCode: "OF-LAY-004",
    name: "Organic Layer Feed",
    category: "organic",
    description: "Certified organic feed for free-range layers",
    unitPrice: 35.0,
    unit: "25kg bag",
    stockLevel: 800,
    minStock: 200,
    status: "active",
    protein: 17.0,
    energy: 2800,
    fiber: 6.0,
    lastUpdated: "2024-01-12",
  },
  {
    id: "5",
    feedTypeCode: "FF-PREM-005",
    name: "Finisher Feed Premium",
    category: "finisher",
    description: "Premium finisher feed for optimal weight gain",
    unitPrice: 26.25,
    unit: "25kg bag",
    stockLevel: 2100,
    minStock: 500,
    status: "active",
    protein: 18.5,
    energy: 3000,
    fiber: 4.5,
    lastUpdated: "2024-01-18",
  },
  {
    id: "6",
    feedTypeCode: "SF-STD-006",
    name: "Starter Feed Standard",
    category: "starter",
    description: "Standard starter feed for commercial operations",
    unitPrice: 23.5,
    unit: "25kg bag",
    stockLevel: 1500,
    minStock: 300,
    status: "active",
    protein: 20.0,
    energy: 2850,
    fiber: 4.5,
    lastUpdated: "2024-01-10",
  },
  {
    id: "7",
    feedTypeCode: "LF-PREM-007",
    name: "Layer Feed Premium",
    category: "layer",
    description: "Premium layer feed with enhanced nutrition",
    unitPrice: 24.75,
    unit: "25kg bag",
    stockLevel: 2800,
    minStock: 600,
    status: "active",
    protein: 18.0,
    energy: 2850,
    fiber: 5.0,
    lastUpdated: "2024-01-17",
  },
  {
    id: "8",
    feedTypeCode: "BF-STD-008",
    name: "Broiler Feed Standard",
    category: "grower",
    description: "Standard broiler grower feed",
    unitPrice: 25.0,
    unit: "25kg bag",
    stockLevel: 2200,
    minStock: 500,
    status: "active",
    protein: 19.0,
    energy: 2950,
    fiber: 4.0,
    lastUpdated: "2024-01-13",
  },
  {
    id: "9",
    feedTypeCode: "OF-START-009",
    name: "Organic Starter Feed",
    category: "organic",
    description: "Organic starter feed for natural farming",
    unitPrice: 32.0,
    unit: "25kg bag",
    stockLevel: 600,
    minStock: 150,
    status: "active",
    protein: 21.0,
    energy: 2900,
    fiber: 5.0,
    lastUpdated: "2024-01-11",
  },
  {
    id: "10",
    feedTypeCode: "BF-BREED-010",
    name: "Breeder Feed Special",
    category: "breeder",
    description: "Specialized nutrition for breeding stock",
    unitPrice: 30.0,
    unit: "25kg bag",
    stockLevel: 400,
    minStock: 100,
    status: "inactive",
    protein: 19.5,
    energy: 2800,
    fiber: 5.5,
    lastUpdated: "2024-01-05",
  },
]

export const feedTypeColumns: ColumnDef<FeedType>[] = [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Select all"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "feedTypeCode",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Code
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => <div className="font-medium">{row.getValue("feedTypeCode")}</div>,
  },
  {
    accessorKey: "name",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Feed Type Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => <div className="max-w-[150px] truncate">{row.getValue("name")}</div>,
  },
  {
    accessorKey: "category",
    header: "Category",
    cell: ({ row }) => {
      const category = row.getValue("category") as string
      return <Badge variant="outline">{category}</Badge>
    },
  },
  {
    accessorKey: "unitPrice",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Price
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const price = Number.parseFloat(row.getValue("unitPrice"))
      const formatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(price)
      return <div className="font-medium">{formatted}</div>
    },
  },
  {
    accessorKey: "stockLevel",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Stock
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const stock = Number.parseFloat(row.getValue("stockLevel"))
      const minStock = row.original.minStock
      return <div className={stock <= minStock ? "text-red-600 font-medium" : ""}>{stock.toLocaleString()}</div>
    },
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      return (
        <Badge variant={status === "active" ? "default" : status === "inactive" ? "secondary" : "destructive"}>
          {status}
        </Badge>
      )
    },
  },
  {
    accessorKey: "protein",
    header: "Protein %",
    cell: ({ row }) => {
      const protein = Number.parseFloat(row.getValue("protein"))
      return <div>{protein}%</div>
    },
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => {
      const feedType = row.original

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem>View details</DropdownMenuItem>
            <DropdownMenuItem>Edit feed type</DropdownMenuItem>
            <DropdownMenuItem>Update stock</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Duplicate feed type</DropdownMenuItem>
            <DropdownMenuItem>Price history</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600">Discontinue</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]

export function FeedTypesManagement() {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})

  const table = useReactTable({
    data,
    columns: feedTypeColumns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  })

  // Calculate stats from data
  const totalFeedTypes = data.length
  const activeFeedTypes = data.filter((feed) => feed.status === "active").length
  const lowStockItems = data.filter((feed) => feed.stockLevel <= feed.minStock).length
  const avgPrice = data.reduce((sum, feed) => sum + feed.unitPrice, 0) / data.length

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Feed Types Management</h2>
          <p className="text-muted-foreground">Manage feed types and inventory levels</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Feed Type
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Feed Types</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalFeedTypes}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+2</span> new this month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Products</CardTitle>
            <BarChart3 className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeFeedTypes}</div>
            <p className="text-xs text-muted-foreground">
              {Math.round((activeFeedTypes / totalFeedTypes) * 100)}% of total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{lowStockItems}</div>
            <p className="text-xs text-muted-foreground">Require restocking</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Price</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${avgPrice.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">Per 25kg bag</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Feed Types</CardTitle>
          <CardDescription>Complete feed type catalog with nutritional information and stock levels.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center py-4 gap-2">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter feed types..."
                value={(table.getColumn("name")?.getFilterValue() as string) ?? ""}
                onChange={(event) => table.getColumn("name")?.setFilterValue(event.target.value)}
                className="w-[200px]"
              />
            </div>
            <Select
              value={(table.getColumn("category")?.getFilterValue() as string) ?? ""}
              onValueChange={(value) => table.getColumn("category")?.setFilterValue(value === "all" ? "" : value)}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="starter">Starter</SelectItem>
                <SelectItem value="grower">Grower</SelectItem>
                <SelectItem value="finisher">Finisher</SelectItem>
                <SelectItem value="layer">Layer</SelectItem>
                <SelectItem value="breeder">Breeder</SelectItem>
                <SelectItem value="organic">Organic</SelectItem>
              </SelectContent>
            </Select>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="ml-auto">
                  Columns <ChevronDown className="ml-2 h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {table
                  .getAllColumns()
                  .filter((column) => column.getCanHide())
                  .map((column) => {
                    return (
                      <DropdownMenuCheckboxItem
                        key={column.id}
                        className="capitalize"
                        checked={column.getIsVisible()}
                        onCheckedChange={(value) => column.toggleVisibility(!!value)}
                      >
                        {column.id}
                      </DropdownMenuCheckboxItem>
                    )
                  })}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
          <div className="rounded-md border">
            <div className="overflow-auto max-h-[600px]">
              <Table>
                <TableHeader>
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => {
                        return (
                          <TableHead key={header.id} className="whitespace-nowrap">
                            {header.isPlaceholder
                              ? null
                              : flexRender(header.column.columnDef.header, header.getContext())}
                          </TableHead>
                        )
                      })}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow key={row.id} data-state={row.getIsSelected() && "selected"}>
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} className="whitespace-nowrap">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={feedTypeColumns.length} className="h-24 text-center">
                        No results.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between space-y-2 sm:space-y-0 py-4">
            <div className="text-sm text-muted-foreground">
              {table.getFilteredSelectedRowModel().rows.length} of {table.getFilteredRowModel().rows.length} row(s)
              selected.
            </div>
            <div className="flex items-center space-x-6 lg:space-x-8">
              <div className="flex items-center space-x-2">
                <p className="text-sm font-medium">Rows per page</p>
                <Select
                  value={`${table.getState().pagination.pageSize}`}
                  onValueChange={(value) => {
                    table.setPageSize(Number(value))
                  }}
                >
                  <SelectTrigger className="h-8 w-[70px]">
                    <SelectValue placeholder={table.getState().pagination.pageSize} />
                  </SelectTrigger>
                  <SelectContent side="top">
                    {[10, 20, 30, 40, 50].map((pageSize) => (
                      <SelectItem key={pageSize} value={`${pageSize}`}>
                        {pageSize}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex w-[100px] items-center justify-center text-sm font-medium">
                Page {table.getState().pagination.pageIndex + 1} of {table.getPageCount()}
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  className="hidden h-8 w-8 p-0 lg:flex"
                  onClick={() => table.setPageIndex(0)}
                  disabled={!table.getCanPreviousPage()}
                >
                  <span className="sr-only">Go to first page</span>
                  {"<<"}
                </Button>
                <Button
                  variant="outline"
                  className="h-8 w-8 p-0"
                  onClick={() => table.previousPage()}
                  disabled={!table.getCanPreviousPage()}
                >
                  <span className="sr-only">Go to previous page</span>
                  {"<"}
                </Button>
                <Button
                  variant="outline"
                  className="h-8 w-8 p-0"
                  onClick={() => table.nextPage()}
                  disabled={!table.getCanNextPage()}
                >
                  <span className="sr-only">Go to next page</span>
                  {">"}
                </Button>
                <Button
                  variant="outline"
                  className="hidden h-8 w-8 p-0 lg:flex"
                  onClick={() => table.setPageIndex(table.getPageCount() - 1)}
                  disabled={!table.getCanNextPage()}
                >
                  <span className="sr-only">Go to last page</span>
                  {">>"}
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
