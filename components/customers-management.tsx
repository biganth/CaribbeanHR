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
  Users,
  DollarSign,
  TrendingUp,
  Star,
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

export type Customer = {
  id: string
  customerCode: string
  name: string
  type: "farm" | "distributor" | "retailer" | "cooperative"
  contact: string
  email: string
  phone: string
  address: string
  status: "active" | "inactive" | "pending"
  totalOrders: number
  totalSpent: number
  lastOrderDate: string
  creditLimit: number
  paymentTerms: string
}

const data: Customer[] = [
  {
    id: "1",
    customerCode: "CUST-001",
    name: "Sunrise Poultry Farm",
    type: "farm",
    contact: "John Anderson",
    email: "john@sunrisepoultry.com",
    phone: "(555) 123-4567",
    address: "123 Farm Road, Springfield",
    status: "active",
    totalOrders: 24,
    totalSpent: 125400,
    lastOrderDate: "2024-01-15",
    creditLimit: 50000,
    paymentTerms: "Net 30",
  },
  {
    id: "2",
    customerCode: "CUST-002",
    name: "Green Valley Farms",
    type: "farm",
    contact: "Sarah Mitchell",
    email: "sarah@greenvalley.com",
    phone: "(555) 234-5678",
    address: "456 Valley Drive, Greenfield",
    status: "active",
    totalOrders: 18,
    totalSpent: 89200,
    lastOrderDate: "2024-01-16",
    creditLimit: 40000,
    paymentTerms: "Net 15",
  },
  {
    id: "3",
    customerCode: "CUST-003",
    name: "Mountain Ridge Poultry",
    type: "farm",
    contact: "Mike Thompson",
    email: "mike@mountainridge.com",
    phone: "(555) 345-6789",
    address: "789 Ridge Lane, Mountain View",
    status: "active",
    totalOrders: 31,
    totalSpent: 156800,
    lastOrderDate: "2024-01-14",
    creditLimit: 60000,
    paymentTerms: "Net 30",
  },
  {
    id: "4",
    customerCode: "CUST-004",
    name: "Coastal Farms Co-op",
    type: "cooperative",
    contact: "Lisa Rodriguez",
    email: "lisa@coastalcoop.com",
    phone: "(555) 456-7890",
    address: "321 Coastal Highway, Seaside",
    status: "active",
    totalOrders: 12,
    totalSpent: 45600,
    lastOrderDate: "2024-01-17",
    creditLimit: 75000,
    paymentTerms: "Net 45",
  },
  {
    id: "5",
    customerCode: "CUST-005",
    name: "Heritage Poultry Ranch",
    type: "farm",
    contact: "Robert Wilson",
    email: "robert@heritage.com",
    phone: "(555) 567-8901",
    address: "654 Heritage Road, Oldtown",
    status: "active",
    totalOrders: 27,
    totalSpent: 134500,
    lastOrderDate: "2024-01-12",
    creditLimit: 55000,
    paymentTerms: "Net 30",
  },
  {
    id: "6",
    customerCode: "CUST-006",
    name: "Prairie Wind Farms",
    type: "farm",
    contact: "Jennifer Davis",
    email: "jennifer@prairiewind.com",
    phone: "(555) 678-9012",
    address: "258 Prairie Road, Windfield",
    status: "inactive",
    totalOrders: 8,
    totalSpent: 23400,
    lastOrderDate: "2023-12-15",
    creditLimit: 30000,
    paymentTerms: "Net 30",
  },
  {
    id: "7",
    customerCode: "CUST-007",
    name: "Golden Egg Producers",
    type: "farm",
    contact: "David Brown",
    email: "david@goldenegg.com",
    phone: "(555) 789-0123",
    address: "654 Golden Road, Eggville",
    status: "active",
    totalOrders: 35,
    totalSpent: 198700,
    lastOrderDate: "2024-01-18",
    creditLimit: 80000,
    paymentTerms: "Net 15",
  },
  {
    id: "8",
    customerCode: "CUST-008",
    name: "Riverside Poultry",
    type: "farm",
    contact: "Amanda Garcia",
    email: "amanda@riverside.com",
    phone: "(555) 890-1234",
    address: "987 River Road, Riverside",
    status: "active",
    totalOrders: 22,
    totalSpent: 112300,
    lastOrderDate: "2024-01-16",
    creditLimit: 45000,
    paymentTerms: "Net 30",
  },
  {
    id: "9",
    customerCode: "CUST-009",
    name: "Valley View Farms",
    type: "farm",
    contact: "Chris Johnson",
    email: "chris@valleyview.com",
    phone: "(555) 901-2345",
    address: "147 Valley View Road, Hillside",
    status: "active",
    totalOrders: 15,
    totalSpent: 67800,
    lastOrderDate: "2024-01-15",
    creditLimit: 35000,
    paymentTerms: "Net 30",
  },
  {
    id: "10",
    customerCode: "CUST-010",
    name: "Hilltop Poultry Farm",
    type: "farm",
    contact: "Maria Lopez",
    email: "maria@hilltop.com",
    phone: "(555) 012-3456",
    address: "369 Hilltop Drive, Summit",
    status: "pending",
    totalOrders: 0,
    totalSpent: 0,
    lastOrderDate: "",
    creditLimit: 25000,
    paymentTerms: "Net 30",
  },
]

export const customerColumns: ColumnDef<Customer>[] = [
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
    accessorKey: "customerCode",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Code
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => <div className="font-medium">{row.getValue("customerCode")}</div>,
  },
  {
    accessorKey: "name",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => <div className="max-w-[150px] truncate">{row.getValue("name")}</div>,
  },
  {
    accessorKey: "type",
    header: "Type",
    cell: ({ row }) => {
      const type = row.getValue("type") as string
      return <Badge variant="outline">{type}</Badge>
    },
  },
  {
    accessorKey: "contact",
    header: "Contact",
    cell: ({ row }) => <div className="max-w-[120px] truncate">{row.getValue("contact")}</div>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      return (
        <Badge variant={status === "active" ? "default" : status === "inactive" ? "secondary" : "outline"}>
          {status}
        </Badge>
      )
    },
  },
  {
    accessorKey: "totalOrders",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Orders
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const orders = Number.parseFloat(row.getValue("totalOrders"))
      return <div>{orders.toLocaleString()}</div>
    },
  },
  {
    accessorKey: "totalSpent",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Total Spent
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => {
      const amount = Number.parseFloat(row.getValue("totalSpent"))
      const formatted = new Intl.NumberFormat("en-US", {
        style: "currency",
        currency: "USD",
      }).format(amount)
      return <div className="font-medium">{formatted}</div>
    },
  },
  {
    id: "actions",
    enableHiding: false,
    cell: ({ row }) => {
      const customer = row.original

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
            <DropdownMenuItem>View profile</DropdownMenuItem>
            <DropdownMenuItem>Edit customer</DropdownMenuItem>
            <DropdownMenuItem>View orders</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>Send email</DropdownMenuItem>
            <DropdownMenuItem>Update credit</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-red-600">Deactivate</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )
    },
  },
]

export function CustomersManagement() {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})

  const table = useReactTable({
    data,
    columns: customerColumns,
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
  const totalCustomers = data.length
  const activeCustomers = data.filter((customer) => customer.status === "active").length
  const totalRevenue = data.reduce((sum, customer) => sum + customer.totalSpent, 0)
  const avgCustomerValue = totalRevenue / activeCustomers

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Customers Management</h2>
          <p className="text-muted-foreground">Manage customer relationships and accounts</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Customer
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCustomers}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+15%</span> from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Customers</CardTitle>
            <Star className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeCustomers}</div>
            <p className="text-xs text-muted-foreground">
              {Math.round((activeCustomers / totalCustomers) * 100)}% of total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+22.5%</span> from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Customer Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${Math.round(avgCustomerValue).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Per active customer</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Customers</CardTitle>
          <CardDescription>Comprehensive customer database with contact information and order history.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row items-start sm:items-center py-4 gap-2">
            <div className="flex items-center space-x-2">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Filter customers..."
                value={(table.getColumn("name")?.getFilterValue() as string) ?? ""}
                onChange={(event) => table.getColumn("name")?.setFilterValue(event.target.value)}
                className="w-[200px]"
              />
            </div>
            <Select
              value={(table.getColumn("status")?.getFilterValue() as string) ?? ""}
              onValueChange={(value) => table.getColumn("status")?.setFilterValue(value === "all" ? "" : value)}
            >
              <SelectTrigger className="w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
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
                      <TableCell colSpan={customerColumns.length} className="h-24 text-center">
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
