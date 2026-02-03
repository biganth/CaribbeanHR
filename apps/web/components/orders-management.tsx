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
  MoreHorizontal,
  Plus,
  Search,
  ShoppingCart,
  Clock,
  DollarSign,
  TrendingUp,
  X,
  Calendar,
  Filter,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Input } from "@/components/ui/input"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar as CalendarComponent } from "@/components/ui/calendar"
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { format } from "date-fns"
import { CreateOrderPage } from "./create-order-page"
import { OrderDetailsPage } from "./order-details-page"

export type Order = {
  id: string
  orderNumber: string
  customer: string
  feedType: string
  quantity: number
  unit: string
  unitPrice: number
  totalAmount: number
  status: "pending" | "confirmed" | "processing" | "out for delivery" | "delivered" | "cancelled"
  priority: "low" | "medium" | "high" | "urgent"
  orderDate: string
  deliveryDate: string
  paymentStatus: "pending" | "paid" | "overdue"
  salesRep: string
}

const data: Order[] = [
  {
    id: "1",
    orderNumber: "ORD-2024-001",
    customer: "Sunrise Poultry Farm",
    feedType: "Starter Feed Premium",
    quantity: 500,
    unit: "bags",
    unitPrice: 25.5,
    totalAmount: 12750,
    status: "confirmed",
    priority: "high",
    orderDate: "2024-01-15",
    deliveryDate: "2024-01-20",
    paymentStatus: "paid",
    salesRep: "John Smith",
  },
  {
    id: "2",
    orderNumber: "ORD-2024-002",
    customer: "Green Valley Farms",
    feedType: "Layer Feed Standard",
    quantity: 1200,
    unit: "bags",
    unitPrice: 22.0,
    totalAmount: 26400,
    status: "processing",
    priority: "medium",
    orderDate: "2024-01-16",
    deliveryDate: "2024-01-22",
    paymentStatus: "pending",
    salesRep: "Sarah Johnson",
  },
  {
    id: "3",
    orderNumber: "ORD-2024-003",
    customer: "Mountain Ridge Poultry",
    feedType: "Broiler Feed High Energy",
    quantity: 800,
    unit: "bags",
    unitPrice: 28.75,
    totalAmount: 23000,
    status: "out for delivery",
    priority: "high",
    orderDate: "2024-01-14",
    deliveryDate: "2024-01-19",
    paymentStatus: "paid",
    salesRep: "Mike Davis",
  },
  {
    id: "4",
    orderNumber: "ORD-2024-004",
    customer: "Coastal Farms Co-op",
    feedType: "Organic Layer Feed",
    quantity: 300,
    unit: "bags",
    unitPrice: 35.0,
    totalAmount: 10500,
    status: "pending",
    priority: "low",
    orderDate: "2024-01-17",
    deliveryDate: "2024-01-25",
    paymentStatus: "pending",
    salesRep: "Emily Wilson",
  },
  {
    id: "5",
    orderNumber: "ORD-2024-005",
    customer: "Heritage Poultry Ranch",
    feedType: "Finisher Feed Premium",
    quantity: 600,
    unit: "bags",
    unitPrice: 26.25,
    totalAmount: 15750,
    status: "delivered",
    priority: "medium",
    orderDate: "2024-01-12",
    deliveryDate: "2024-01-18",
    paymentStatus: "paid",
    salesRep: "John Smith",
  },
  {
    id: "6",
    orderNumber: "ORD-2024-006",
    customer: "Prairie Wind Farms",
    feedType: "Starter Feed Standard",
    quantity: 400,
    unit: "bags",
    unitPrice: 23.5,
    totalAmount: 9400,
    status: "cancelled",
    priority: "low",
    orderDate: "2024-01-13",
    deliveryDate: "2024-01-21",
    paymentStatus: "pending",
    salesRep: "Sarah Johnson",
  },
  {
    id: "7",
    orderNumber: "ORD-2024-007",
    customer: "Golden Egg Producers",
    feedType: "Layer Feed Premium",
    quantity: 1000,
    unit: "bags",
    unitPrice: 24.75,
    totalAmount: 24750,
    status: "confirmed",
    priority: "urgent",
    orderDate: "2024-01-18",
    deliveryDate: "2024-01-23",
    paymentStatus: "paid",
    salesRep: "Mike Davis",
  },
  {
    id: "8",
    orderNumber: "ORD-2024-008",
    customer: "Riverside Poultry",
    feedType: "Broiler Feed Standard",
    quantity: 750,
    unit: "bags",
    unitPrice: 25.0,
    totalAmount: 18750,
    status: "processing",
    priority: "high",
    orderDate: "2024-01-16",
    deliveryDate: "2024-01-24",
    paymentStatus: "pending",
    salesRep: "Emily Wilson",
  },
  {
    id: "9",
    orderNumber: "ORD-2024-009",
    customer: "Valley View Farms",
    feedType: "Organic Starter Feed",
    quantity: 200,
    unit: "bags",
    unitPrice: 32.0,
    totalAmount: 6400,
    status: "out for delivery",
    priority: "medium",
    orderDate: "2024-01-15",
    deliveryDate: "2024-01-20",
    paymentStatus: "paid",
    salesRep: "John Smith",
  },
  {
    id: "10",
    orderNumber: "ORD-2024-010",
    customer: "Hilltop Poultry Farm",
    feedType: "Layer Feed Standard",
    quantity: 900,
    unit: "bags",
    unitPrice: 22.0,
    totalAmount: 19800,
    status: "pending",
    priority: "medium",
    orderDate: "2024-01-19",
    deliveryDate: "2024-01-26",
    paymentStatus: "pending",
    salesRep: "Sarah Johnson",
  },
]

// Get unique values for filters
const uniqueCustomers = Array.from(new Set(data.map((order) => order.customer))).sort()
const uniqueFeedTypes = Array.from(new Set(data.map((order) => order.feedType))).sort()
const uniqueStatuses = Array.from(new Set(data.map((order) => order.status))).sort()

// Multi-select filter component for customers
function CustomerFilter({ column }: { column: any }) {
  const selectedValues = new Set(column?.getFilterValue() as string[])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-muted">
          <Filter className={`h-3 w-3 ${selectedValues.size > 0 ? "text-blue-600" : "text-muted-foreground"}`} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search customers..." />
          <CommandList>
            <CommandEmpty>No customers found.</CommandEmpty>
            <CommandGroup>
              {uniqueCustomers.map((customer) => {
                const isSelected = selectedValues.has(customer)
                return (
                  <CommandItem
                    key={customer}
                    onSelect={() => {
                      if (isSelected) {
                        selectedValues.delete(customer)
                      } else {
                        selectedValues.add(customer)
                      }
                      const filterValues = Array.from(selectedValues)
                      column?.setFilterValue(filterValues.length ? filterValues : undefined)
                    }}
                  >
                    <div className="flex items-center space-x-2">
                      <Checkbox checked={isSelected} />
                      <span>{customer}</span>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Multi-select filter component for feed types
function FeedTypeFilter({ column }: { column: any }) {
  const selectedValues = new Set(column?.getFilterValue() as string[])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-muted">
          <Filter className={`h-3 w-3 ${selectedValues.size > 0 ? "text-blue-600" : "text-muted-foreground"}`} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[200px] p-0" align="start">
        <Command>
          <CommandInput placeholder="Search feed types..." />
          <CommandList>
            <CommandEmpty>No feed types found.</CommandEmpty>
            <CommandGroup>
              {uniqueFeedTypes.map((feedType) => {
                const isSelected = selectedValues.has(feedType)
                return (
                  <CommandItem
                    key={feedType}
                    onSelect={() => {
                      if (isSelected) {
                        selectedValues.delete(feedType)
                      } else {
                        selectedValues.add(feedType)
                      }
                      const filterValues = Array.from(selectedValues)
                      column?.setFilterValue(filterValues.length ? filterValues : undefined)
                    }}
                  >
                    <div className="flex items-center space-x-2">
                      <Checkbox checked={isSelected} />
                      <span>{feedType}</span>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

// Multi-select filter component for status
function StatusFilter({ column }: { column: any }) {
  const selectedValues = new Set(column?.getFilterValue() as string[])

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="sm" className="h-6 w-6 p-0 hover:bg-muted">
          <Filter className={`h-3 w-3 ${selectedValues.size > 0 ? "text-blue-600" : "text-muted-foreground"}`} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-[150px] p-0" align="start">
        <Command>
          <CommandList>
            <CommandGroup>
              {uniqueStatuses.map((status) => {
                const isSelected = selectedValues.has(status)
                return (
                  <CommandItem
                    key={status}
                    onSelect={() => {
                      if (isSelected) {
                        selectedValues.delete(status)
                      } else {
                        selectedValues.add(status)
                      }
                      const filterValues = Array.from(selectedValues)
                      column?.setFilterValue(filterValues.length ? filterValues : undefined)
                    }}
                  >
                    <div className="flex items-center space-x-2">
                      <Checkbox checked={isSelected} />
                      <span className="capitalize">{status}</span>
                    </div>
                  </CommandItem>
                )
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function OrdersManagement() {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})
  const [globalFilter, setGlobalFilter] = React.useState("")
  const [dateRange, setDateRange] = React.useState<{ from?: Date; to?: Date }>({})
  const [showCreateOrderPage, setShowCreateOrderPage] = React.useState(false)
  const [selectedOrderId, setSelectedOrderId] = React.useState<string | null>(null)

  const columns: ColumnDef<Order>[] = [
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
      accessorKey: "orderNumber",
      header: ({ column }) => {
        return (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
            Order #
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
      cell: ({ row }) => (
        <div
          className="font-medium cursor-pointer hover:text-blue-600 hover:underline"
          onClick={() => setSelectedOrderId(row.original.id)}
        >
          {row.getValue("orderNumber")}
        </div>
      ),
    },
    {
      accessorKey: "customer",
      header: ({ column }) => {
        return (
          <div className="flex items-center space-x-1">
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
              Customer
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
            <CustomerFilter column={column} />
          </div>
        )
      },
      cell: ({ row }) => (
        <div
          className="max-w-[150px] truncate cursor-pointer hover:text-blue-600"
          onClick={() => setSelectedOrderId(row.original.id)}
        >
          {row.getValue("customer")}
        </div>
      ),
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
      },
    },
    {
      accessorKey: "feedType",
      header: ({ column }) => {
        return (
          <div className="flex items-center space-x-1">
            <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
              Feed Type
              <ArrowUpDown className="ml-2 h-4 w-4" />
            </Button>
            <FeedTypeFilter column={column} />
          </div>
        )
      },
      cell: ({ row }) => <div className="max-w-[120px] truncate">{row.getValue("feedType")}</div>,
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
      },
    },
    {
      accessorKey: "quantity",
      header: ({ column }) => {
        return (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
            Qty
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
      cell: ({ row }) => {
        const quantity = Number.parseFloat(row.getValue("quantity"))
        return <div>{quantity.toLocaleString()}</div>
      },
    },
    {
      accessorKey: "totalAmount",
      header: ({ column }) => {
        return (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
            Amount
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
      cell: ({ row }) => {
        const amount = Number.parseFloat(row.getValue("totalAmount"))
        const formatted = new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
        }).format(amount)
        return <div className="font-medium">{formatted}</div>
      },
    },
    {
      accessorKey: "status",
      header: ({ column }) => {
        return (
          <div className="flex items-center space-x-1">
            <span className="text-sm font-medium">Status</span>
            <StatusFilter column={column} />
          </div>
        )
      },
      cell: ({ row }) => {
        const status = row.getValue("status") as string
        return (
          <Badge
            variant={
              status === "delivered"
                ? "default" // Green/dark for completed
                : status === "out for delivery"
                  ? "secondary" // Blue for in transit
                  : status === "processing"
                    ? "outline" // Orange/yellow for in progress
                    : status === "confirmed"
                      ? "default" // Green for confirmed
                      : status === "cancelled"
                        ? "destructive" // Red for cancelled
                        : "secondary" // Gray for pending
            }
            className={
              status === "delivered"
                ? "bg-green-100 text-green-800 hover:bg-green-100"
                : status === "out for delivery"
                  ? "bg-blue-100 text-blue-800 hover:bg-blue-100"
                  : status === "processing"
                    ? "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
                    : status === "confirmed"
                      ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
                      : status === "cancelled"
                        ? "" // Keep default destructive styling
                        : "bg-gray-100 text-gray-800 hover:bg-gray-100"
            }
          >
            {status}
          </Badge>
        )
      },
      filterFn: (row, id, value) => {
        return value.includes(row.getValue(id))
      },
    },
    {
      id: "actions",
      enableHiding: false,
      cell: ({ row }) => {
        const order = row.original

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
              <DropdownMenuItem onClick={() => setSelectedOrderId(order.id)}>View details</DropdownMenuItem>
              <DropdownMenuItem onClick={() => navigator.clipboard.writeText(order.id)}>Copy order ID</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Edit order</DropdownMenuItem>
              <DropdownMenuItem>Duplicate</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem>Update status</DropdownMenuItem>
              <DropdownMenuItem>Send invoice</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="text-red-600">Cancel order</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ]

  const table = useReactTable({
    data,
    columns,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    onColumnVisibilityChange: setColumnVisibility,
    onRowSelectionChange: setRowSelection,
    onGlobalFilterChange: setGlobalFilter,
    globalFilterFn: "includesString",
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
      globalFilter,
    },
  })

  // Show create order page
  if (showCreateOrderPage) {
    return <CreateOrderPage onBack={() => setShowCreateOrderPage(false)} />
  }

  // Show order details page
  if (selectedOrderId) {
    return <OrderDetailsPage orderId={selectedOrderId} onBack={() => setSelectedOrderId(null)} />
  }

  // Clear all filters
  const clearAllFilters = () => {
    setGlobalFilter("")
    setDateRange({})
    setColumnFilters([])
    table.resetColumnFilters()
  }

  // Check if any filters are active
  const hasActiveFilters = globalFilter || dateRange.from || dateRange.to || columnFilters.length > 0

  // Calculate stats from data
  const totalOrders = data.length
  const pendingOrders = data.filter((order) => order.status === "pending").length
  const totalValue = data.reduce((sum, order) => sum + order.totalAmount, 0)
  const avgOrderValue = totalValue / totalOrders

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Order Management</h2>
        </div>
        <Button onClick={() => setShowCreateOrderPage(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Create Order
        </Button>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalOrders}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+12%</span> from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            <Clock className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{pendingOrders}</div>
            <p className="text-xs text-muted-foreground">Awaiting confirmation</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalValue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+18.2%</span> from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Order Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${Math.round(avgOrderValue).toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Per order</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Orders</CardTitle>
        </CardHeader>
        <CardContent>
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-4 mb-4">
            {/* Global Search */}
            <div className="flex items-center space-x-2 min-w-[200px]">
              <Search className="h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search orders..."
                value={globalFilter}
                onChange={(event) => setGlobalFilter(event.target.value)}
                className="w-full"
              />
            </div>

            {/* Date Range Picker */}
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className="w-[200px] justify-start text-left font-normal">
                  <Calendar className="mr-2 h-4 w-4" />
                  {dateRange.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pick a date range</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <CalendarComponent
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>

            {/* Clear All Filters Button */}
            {hasActiveFilters && (
              <Button variant="outline" onClick={clearAllFilters} className="h-10">
                <X className="mr-2 h-4 w-4" />
                Clear All Filters
              </Button>
            )}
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
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && "selected"}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => setSelectedOrderId(row.original.id)}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} className="whitespace-nowrap">
                            {flexRender(cell.column.columnDef.cell, cell.getContext())}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={columns.length} className="h-24 text-center">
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
