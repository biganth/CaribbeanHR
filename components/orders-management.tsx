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
import { format } from "date-fns"

export type Order = {
  id: string
  orderNumber: string
  customer: string
  feedType: string
  quantity: number
  unit: string
  unitPrice: number
  totalAmount: number
  status: "pending" | "confirmed" | "processing" | "shipped" | "delivered" | "cancelled"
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
    status: "shipped",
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
    status: "shipped",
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

// Get unique customers and feed types for filter options
const uniqueCustomers = Array.from(new Set(data.map((order) => order.customer))).sort()
const uniqueFeedTypes = Array.from(new Set(data.map((order) => order.feedType))).sort()

export const columns: ColumnDef<Order>[] = [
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
    cell: ({ row }) => <div className="font-medium">{row.getValue("orderNumber")}</div>,
  },
  {
    accessorKey: "customer",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Customer
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => <div className="max-w-[150px] truncate">{row.getValue("customer")}</div>,
  },
  {
    accessorKey: "feedType",
    header: ({ column }) => {
      return (
        <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}>
          Feed Type
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      )
    },
    cell: ({ row }) => <div className="max-w-[120px] truncate">{row.getValue("feedType")}</div>,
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
    header: "Status",
    cell: ({ row }) => {
      const status = row.getValue("status") as string
      return (
        <Badge
          variant={
            status === "delivered"
              ? "default"
              : status === "shipped"
                ? "secondary"
                : status === "processing"
                  ? "outline"
                  : status === "confirmed"
                    ? "outline"
                    : status === "cancelled"
                      ? "destructive"
                      : "secondary"
          }
        >
          {status}
        </Badge>
      )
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
            <DropdownMenuItem onClick={() => navigator.clipboard.writeText(order.id)}>Copy order ID</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem>View details</DropdownMenuItem>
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

export function OrdersManagement() {
  const [sorting, setSorting] = React.useState<SortingState>([])
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>([])
  const [columnVisibility, setColumnVisibility] = React.useState<VisibilityState>({})
  const [rowSelection, setRowSelection] = React.useState({})

  // Filter states
  const [searchValue, setSearchValue] = React.useState("")
  const [selectedCustomer, setSelectedCustomer] = React.useState("all")
  const [selectedFeedType, setSelectedFeedType] = React.useState("all")
  const [selectedStatus, setSelectedStatus] = React.useState("all")
  const [dateRange, setDateRange] = React.useState<{ from?: Date; to?: Date }>({})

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
    state: {
      sorting,
      columnFilters,
      columnVisibility,
      rowSelection,
    },
  })

  // Apply filters
  React.useEffect(() => {
    const filters: ColumnFiltersState = []

    if (searchValue) {
      filters.push({ id: "orderNumber", value: searchValue })
    }
    if (selectedCustomer !== "all") {
      filters.push({ id: "customer", value: selectedCustomer })
    }
    if (selectedFeedType !== "all") {
      filters.push({ id: "feedType", value: selectedFeedType })
    }
    if (selectedStatus !== "all") {
      filters.push({ id: "status", value: selectedStatus })
    }

    setColumnFilters(filters)
  }, [searchValue, selectedCustomer, selectedFeedType, selectedStatus])

  // Clear all filters
  const clearFilters = () => {
    setSearchValue("")
    setSelectedCustomer("all")
    setSelectedFeedType("all")
    setSelectedStatus("all")
    setDateRange({})
    setColumnFilters([])
  }

  // Get active filter count
  const activeFiltersCount = [
    searchValue,
    selectedCustomer !== "all" ? selectedCustomer : null,
    selectedFeedType !== "all" ? selectedFeedType : null,
    selectedStatus !== "all" ? selectedStatus : null,
    dateRange.from || dateRange.to ? "date" : null,
  ].filter(Boolean).length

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
        <Button>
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
          {/* Comprehensive Filter Bar */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-4">
              {/* Search */}
              <div className="flex items-center space-x-2 min-w-[200px]">
                <Search className="h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search orders..."
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  className="w-full"
                />
              </div>

              {/* Customer Filter */}
              <Select value={selectedCustomer} onValueChange={setSelectedCustomer}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Customers" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Customers</SelectItem>
                  {uniqueCustomers.map((customer) => (
                    <SelectItem key={customer} value={customer}>
                      {customer}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Feed Type Filter */}
              <Select value={selectedFeedType} onValueChange={setSelectedFeedType}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="All Feed Types" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Feed Types</SelectItem>
                  {uniqueFeedTypes.map((feedType) => (
                    <SelectItem key={feedType} value={feedType}>
                      {feedType}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Status Filter */}
              <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                <SelectTrigger className="w-[150px]">
                  <SelectValue placeholder="All Statuses" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="confirmed">Confirmed</SelectItem>
                  <SelectItem value="processing">Processing</SelectItem>
                  <SelectItem value="shipped">Shipped</SelectItem>
                  <SelectItem value="delivered">Delivered</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>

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

              {/* Clear Filters Button */}
              {activeFiltersCount > 0 && (
                <Button variant="outline" onClick={clearFilters} className="h-10">
                  <X className="mr-2 h-4 w-4" />
                  Clear Filters ({activeFiltersCount})
                </Button>
              )}
            </div>

            {/* Active Filter Chips */}
            {activeFiltersCount > 0 && (
              <div className="flex flex-wrap gap-2">
                {searchValue && (
                  <Badge variant="secondary" className="gap-1">
                    Search: {searchValue}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSearchValue("")} />
                  </Badge>
                )}
                {selectedCustomer !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    Customer: {selectedCustomer}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedCustomer("all")} />
                  </Badge>
                )}
                {selectedFeedType !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    Feed Type: {selectedFeedType}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedFeedType("all")} />
                  </Badge>
                )}
                {selectedStatus !== "all" && (
                  <Badge variant="secondary" className="gap-1">
                    Status: {selectedStatus}
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setSelectedStatus("all")} />
                  </Badge>
                )}
                {(dateRange.from || dateRange.to) && (
                  <Badge variant="secondary" className="gap-1">
                    Date Range
                    <X className="h-3 w-3 cursor-pointer" onClick={() => setDateRange({})} />
                  </Badge>
                )}
              </div>
            )}
          </div>

          <div className="rounded-md border mt-4">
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
