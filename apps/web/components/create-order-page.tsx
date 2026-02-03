"use client"

import * as React from "react"
import { CalendarIcon, Plus, Search, Trash2, ArrowLeft, Save, Send } from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"

// Add this after the imports
const COMPANY_INFO = {
  name: "SuperFeeds",
  logo: "https://img1.wsimg.com/isteam/ip/49621da0-9e32-4b92-bd96-7e6ce9b6a7eb/blob-7172f9a.png/:/rs=w:1350,m",
  address: "1234 Feed Mill Road",
  city: "Springfield, IL 62701",
  phone: "(555) 123-FEED",
  email: "orders@superfeeds.com",
  website: "www.superfeeds.com",
}

// Mock data for customers
const mockCustomers = [
  {
    id: "1",
    name: "Sunrise Poultry Farm",
    email: "contact@sunrisepoultry.com",
    phone: "(555) 123-4567",
    address: "123 Farm Road, Springfield, IL 62701",
    contact: "John Anderson",
  },
  {
    id: "2",
    name: "Green Valley Farms",
    email: "info@greenvalley.com",
    phone: "(555) 234-5678",
    address: "456 Valley Drive, Greenfield, OH 45123",
    contact: "Sarah Mitchell",
  },
  {
    id: "3",
    name: "Mountain Ridge Poultry",
    email: "orders@mountainridge.com",
    phone: "(555) 345-6789",
    address: "789 Ridge Lane, Mountain View, CA 94041",
    contact: "Mike Thompson",
  },
  {
    id: "4",
    name: "Coastal Farms Co-op",
    email: "sales@coastalcoop.com",
    phone: "(555) 456-7890",
    address: "321 Coastal Highway, Seaside, OR 97138",
    contact: "Lisa Rodriguez",
  },
  {
    id: "5",
    name: "Heritage Poultry Ranch",
    email: "contact@heritage.com",
    phone: "(555) 567-8901",
    address: "654 Heritage Road, Oldtown, TX 75432",
    contact: "Robert Wilson",
  },
]

// Mock data for customer order history
const mockOrderHistory = {
  "1": [
    { orderDate: "2024-01-10", feedType: "Starter Feed Premium", deliveryDate: "2024-01-15", driver: "Mike Johnson" },
    { orderDate: "2024-01-05", feedType: "Layer Feed Standard", deliveryDate: "2024-01-10", driver: "Sarah Wilson" },
    { orderDate: "2023-12-28", feedType: "Broiler Feed High Energy", deliveryDate: "2024-01-02", driver: "Tom Davis" },
    { orderDate: "2023-12-20", feedType: "Starter Feed Premium", deliveryDate: "2023-12-25", driver: "Mike Johnson" },
    { orderDate: "2023-12-15", feedType: "Layer Feed Premium", deliveryDate: "2023-12-20", driver: "Lisa Brown" },
  ],
  "2": [
    { orderDate: "2024-01-12", feedType: "Organic Layer Feed", deliveryDate: "2024-01-17", driver: "Tom Davis" },
    { orderDate: "2024-01-08", feedType: "Layer Feed Standard", deliveryDate: "2024-01-13", driver: "Sarah Wilson" },
    { orderDate: "2024-01-03", feedType: "Finisher Feed Premium", deliveryDate: "2024-01-08", driver: "Mike Johnson" },
    { orderDate: "2023-12-25", feedType: "Starter Feed Standard", deliveryDate: "2023-12-30", driver: "Lisa Brown" },
    { orderDate: "2023-12-18", feedType: "Layer Feed Premium", deliveryDate: "2023-12-23", driver: "Tom Davis" },
  ],
  // Add more mock data for other customers as needed
}

// Mock data for feed types with inventory
const mockFeedTypes = [
  { id: "1", name: "Starter Feed Premium", availableBags: 2500, pricePerBag: 25.5 },
  { id: "2", name: "Layer Feed Standard", availableBags: 3200, pricePerBag: 22.0 },
  { id: "3", name: "Broiler Feed High Energy", availableBags: 1800, pricePerBag: 28.75 },
  { id: "4", name: "Organic Layer Feed", availableBags: 800, pricePerBag: 35.0 },
  { id: "5", name: "Finisher Feed Premium", availableBags: 2100, pricePerBag: 26.25 },
  { id: "6", name: "Starter Feed Standard", availableBags: 1500, pricePerBag: 23.5 },
  { id: "7", name: "Layer Feed Premium", availableBags: 2800, pricePerBag: 24.75 },
  { id: "8", name: "Broiler Feed Standard", availableBags: 2200, pricePerBag: 25.0 },
]

interface LineItem {
  id: string
  feedTypeId: string
  quantity: number
}

interface CreateOrderPageProps {
  onBack: () => void
}

export function CreateOrderPage({ onBack }: CreateOrderPageProps) {
  const [customerSearch, setCustomerSearch] = React.useState("")
  const [selectedCustomer, setSelectedCustomer] = React.useState<(typeof mockCustomers)[0] | null>(null)
  const [showCustomerDropdown, setShowCustomerDropdown] = React.useState(false)
  const [deliveryDate, setDeliveryDate] = React.useState<Date>()
  const [lineItems, setLineItems] = React.useState<LineItem[]>([{ id: "1", feedTypeId: "", quantity: 0 }])
  const [errors, setErrors] = React.useState<Record<string, string>>({})
  const [orderStatus, setOrderStatus] = React.useState<"draft" | "submitted" | null>(null)

  // Close dropdown when clicking outside
  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Element
      if (!target.closest("[data-customer-dropdown]")) {
        setShowCustomerDropdown(false)
      }
    }

    if (showCustomerDropdown) {
      document.addEventListener("mousedown", handleClickOutside)
      return () => document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [showCustomerDropdown])

  // Filter customers based on search
  const filteredCustomers = mockCustomers.filter(
    (customer) =>
      customer.name.toLowerCase().includes(customerSearch.toLowerCase()) ||
      customer.email.toLowerCase().includes(customerSearch.toLowerCase()),
  )

  // Handle customer selection
  const handleCustomerSelect = (customer: (typeof mockCustomers)[0]) => {
    setSelectedCustomer(customer)
    setCustomerSearch(customer.name)
    setShowCustomerDropdown(false)
    // Clear customer error
    const newErrors = { ...errors }
    delete newErrors.customer
    setErrors(newErrors)
  }

  // Handle customer search input
  const handleCustomerSearchChange = (value: string) => {
    setCustomerSearch(value)
    setSelectedCustomer(null)
    setShowCustomerDropdown(value.length > 0)
  }

  // Add new line item
  const addLineItem = () => {
    const newLineItem: LineItem = {
      id: Date.now().toString(),
      feedTypeId: "",
      quantity: 0,
    }
    setLineItems([...lineItems, newLineItem])
  }

  // Remove line item
  const removeLineItem = (id: string) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter((item) => item.id !== id))
      // Clear any errors for this line item
      const newErrors = { ...errors }
      delete newErrors[`feedType-${id}`]
      delete newErrors[`quantity-${id}`]
      setErrors(newErrors)
    }
  }

  // Update line item
  const updateLineItem = (id: string, field: keyof LineItem, value: string | number) => {
    setLineItems(lineItems.map((item) => (item.id === id ? { ...item, [field]: value } : item)))

    // Clear errors for this field
    const newErrors = { ...errors }
    delete newErrors[`${field}-${id}`]
    setErrors(newErrors)
  }

  // Get feed type by ID
  const getFeedType = (id: string) => mockFeedTypes.find((ft) => ft.id === id)

  // Get valid line items (complete line items with feed type and quantity > 0)
  const getValidLineItems = () => {
    return lineItems.filter((item) => item.feedTypeId && item.quantity > 0)
  }

  // Calculate totals
  const calculateTotals = () => {
    let totalWeight = 0
    let totalItems = 0

    const validItems = getValidLineItems()
    validItems.forEach((item) => {
      totalWeight += item.quantity * 30 // 30 KGs per bag
      totalItems += 1
    })

    return { totalWeight, totalItems }
  }

  // Validate form
  const validateForm = () => {
    const newErrors: Record<string, string> = {}

    // Validate customer
    if (!selectedCustomer) {
      newErrors.customer = "Please select a customer"
    }

    // Validate delivery date
    if (!deliveryDate) {
      newErrors.deliveryDate = "Please select a delivery date"
    }

    // Validate line items
    const validItems = getValidLineItems()
    if (validItems.length === 0) {
      newErrors.lineItems = "At least one complete line item is required"
    }

    // Validate individual line items for quantity limits
    lineItems.forEach((item) => {
      if (item.feedTypeId && item.quantity > 0) {
        const feedType = getFeedType(item.feedTypeId)
        if (feedType && item.quantity > feedType.availableBags) {
          newErrors[`quantity-${item.id}`] = `Quantity exceeds available inventory (${feedType.availableBags} bags)`
        }
      } else if (item.feedTypeId || item.quantity > 0) {
        // Partial line item
        if (!item.feedTypeId) {
          newErrors[`feedType-${item.id}`] = "Please select a feed type"
        }
        if (item.quantity <= 0) {
          newErrors[`quantity-${item.id}`] = "Please enter a valid quantity"
        }
      }
    })

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // Handle save as draft
  const handleSaveOrder = () => {
    if (!selectedCustomer) {
      setErrors({ customer: "Please select a customer to save order" })
      return
    }

    // TODO: Implement actual draft order saving
    console.log("Saving draft order:", {
      customer: selectedCustomer,
      deliveryDate,
      lineItems: getValidLineItems(),
      status: "draft",
    })
    setOrderStatus("draft")
    setTimeout(() => setOrderStatus(null), 3000) // Clear status after 3 seconds
  }

  // Handle form submission
  const handleSubmitOrder = () => {
    if (validateForm()) {
      // TODO: Implement actual order creation
      console.log("Submitting order:", {
        customer: selectedCustomer,
        deliveryDate,
        lineItems: getValidLineItems(),
        status: "submitted",
      })
      setOrderStatus("submitted")
      setTimeout(() => {
        onBack() // Return to orders list after successful submission
      }, 2000)
    }
  }

  const { totalWeight, totalItems } = calculateTotals()
  const validLineItems = getValidLineItems()
  const customerOrderHistory = selectedCustomer ? mockOrderHistory[selectedCustomer.id] || [] : []

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button variant="outline" onClick={onBack}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Orders
          </Button>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">Create New Order</h2>
            <p className="text-muted-foreground">Fill in the order details below to create a new order</p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          {orderStatus === "draft" && (
            <Badge variant="secondary" className="bg-blue-100 text-blue-800">
              Order Saved as Draft
            </Badge>
          )}
          {orderStatus === "submitted" && (
            <Badge variant="default" className="bg-green-100 text-green-800">
              Order Submitted Successfully
            </Badge>
          )}
          <Button variant="outline" onClick={handleSaveOrder} disabled={!selectedCustomer}>
            <Save className="h-4 w-4 mr-2" />
            Save Order
          </Button>
          <Button onClick={handleSubmitOrder}>
            <Send className="h-4 w-4 mr-2" />
            Submit Order
          </Button>
        </div>
      </div>

      {/* Customer Selection Row - Three Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Customer Selection - Always Visible */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Selection</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Label htmlFor="customer">Customer *</Label>
              <div className="relative" data-customer-dropdown>
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="customer"
                    placeholder="Search customers..."
                    value={customerSearch}
                    onChange={(e) => handleCustomerSearchChange(e.target.value)}
                    onFocus={() => setShowCustomerDropdown(true)}
                    className={`pl-10 ${errors.customer ? "border-red-500" : ""}`}
                  />
                </div>

                {showCustomerDropdown && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {customerSearch.length === 0 ? (
                      // Show all customers when no search text
                      <>
                        <div className="px-4 py-2 text-xs text-gray-500 bg-gray-50 border-b">
                          All Customers ({mockCustomers.length})
                        </div>
                        {mockCustomers.map((customer) => (
                          <div
                            key={customer.id}
                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                            onClick={() => handleCustomerSelect(customer)}
                          >
                            <div className="font-bold text-gray-900">{customer.name}</div>
                            <div className="text-sm text-gray-600">{customer.email}</div>
                          </div>
                        ))}
                        <div className="px-4 py-3 border-t border-gray-200 bg-gray-50">
                          <Button variant="outline" size="sm" className="w-full">
                            <Plus className="h-4 w-4 mr-2" />
                            Create New Customer
                          </Button>
                        </div>
                      </>
                    ) : filteredCustomers.length > 0 ? (
                      // Show filtered results when searching
                      <>
                        <div className="px-4 py-2 text-xs text-gray-500 bg-gray-50 border-b">
                          Found {filteredCustomers.length} customer{filteredCustomers.length !== 1 ? "s" : ""}
                        </div>
                        {filteredCustomers.map((customer) => (
                          <div
                            key={customer.id}
                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer border-b border-gray-100 last:border-b-0"
                            onClick={() => handleCustomerSelect(customer)}
                          >
                            <div className="font-bold text-gray-900">{customer.name}</div>
                            <div className="text-sm text-gray-600">{customer.email}</div>
                          </div>
                        ))}
                      </>
                    ) : (
                      // Show no results found
                      <div className="px-4 py-3">
                        <div className="text-sm text-gray-500 mb-2">No customers found for "{customerSearch}"</div>
                        <Button variant="outline" size="sm" className="w-full">
                          <Plus className="h-4 w-4 mr-2" />
                          Create Customer
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
              {errors.customer && <p className="text-sm text-red-500">{errors.customer}</p>}
            </div>
          </CardContent>
        </Card>

        {/* Customer Information - Shows when customer selected */}
        {selectedCustomer && (
          <Card>
            <CardHeader>
              <CardTitle>Customer Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Business Name</Label>
                <p className="font-medium">{selectedCustomer.name}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Contact Person</Label>
                <p>{selectedCustomer.contact}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Phone</Label>
                <p>{selectedCustomer.phone}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Email</Label>
                <p>{selectedCustomer.email}</p>
              </div>
              <div>
                <Label className="text-sm font-medium text-muted-foreground">Address</Label>
                <p>{selectedCustomer.address}</p>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Recent Orders - Shows when customer selected */}
        {selectedCustomer && (
          <Card>
            <CardHeader>
              <CardTitle>Recent Orders</CardTitle>
            </CardHeader>
            <CardContent>
              {customerOrderHistory.length > 0 ? (
                <div className="space-y-2">
                  {customerOrderHistory.slice(0, 3).map((order, index) => (
                    <div
                      key={index}
                      className="p-3 bg-gray-50 dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
                    >
                      <div className="text-sm space-y-1">
                        <div className="flex justify-between">
                          <span className="font-medium text-gray-900 dark:text-gray-100">Order Date:</span>
                          <span className="text-gray-700 dark:text-gray-300">
                            {new Date(order.orderDate).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium text-gray-900 dark:text-gray-100">Feed Type:</span>
                          <span className="text-xs text-gray-600 dark:text-gray-400">{order.feedType}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium text-gray-900 dark:text-gray-100">Delivery:</span>
                          <span className="text-gray-700 dark:text-gray-300">
                            {new Date(order.deliveryDate).toLocaleDateString()}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="font-medium text-gray-900 dark:text-gray-100">Driver:</span>
                          <span className="text-gray-700 dark:text-gray-300">{order.driver}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  {customerOrderHistory.length > 3 && (
                    <p className="text-xs text-muted-foreground text-center">
                      +{customerOrderHistory.length - 3} more orders
                    </p>
                  )}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <p>No recent orders found</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>

      {/* Order Details Section */}
      {selectedCustomer && (
        <>
          <Separator />

          {/* Delivery Date and Order Items - Side by Side */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Delivery Date */}
            <Card className="md:col-span-1">
              <CardHeader>
                <CardTitle>Delivery Date</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <Label htmlFor="deliveryDate">Expected Delivery Date *</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={`w-full justify-start text-left font-normal ${errors.deliveryDate ? "border-red-500" : ""}`}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {deliveryDate ? format(deliveryDate, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar mode="single" selected={deliveryDate} onSelect={setDeliveryDate} initialFocus />
                    </PopoverContent>
                  </Popover>
                  {errors.deliveryDate && <p className="text-sm text-red-500">{errors.deliveryDate}</p>}
                </div>
              </CardContent>
            </Card>

            {/* Order Items */}
            <Card className="md:col-span-2">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Order Items</CardTitle>
                  <Button onClick={addLineItem} variant="outline" size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Line Item
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {errors.lineItems && <p className="text-sm text-red-500 mb-4">{errors.lineItems}</p>}

                <div className="space-y-4">
                  {lineItems.map((item, index) => {
                    const feedType = getFeedType(item.feedTypeId)
                    const totalItemWeight = item.quantity * 30
                    const itemTotal = feedType ? item.quantity * feedType.pricePerBag : 0
                    const quantityError = errors[`quantity-${item.id}`]
                    const feedTypeError = errors[`feedType-${item.id}`]

                    return (
                      <Card key={item.id} className="border-l-4 border-l-blue-200">
                        <CardContent className="pt-6">
                          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                            {/* Feed Type Selection */}
                            <div className="md:col-span-3 space-y-2">
                              <Label>Feed Type *</Label>
                              <Select
                                value={item.feedTypeId}
                                onValueChange={(value) => updateLineItem(item.id, "feedTypeId", value)}
                              >
                                <SelectTrigger className={feedTypeError ? "border-red-500" : ""}>
                                  <SelectValue placeholder="Select feed type" />
                                </SelectTrigger>
                                <SelectContent>
                                  {mockFeedTypes.map((feedType) => (
                                    <SelectItem key={feedType.id} value={feedType.id}>
                                      {feedType.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                              {feedTypeError && <p className="text-sm text-red-500">{feedTypeError}</p>}

                              {/* Inventory Display */}
                              {feedType && (
                                <div className="text-sm text-muted-foreground">
                                  Available: {feedType.availableBags.toLocaleString()} bags
                                </div>
                              )}
                            </div>

                            {/* Quantity Input */}
                            <div className="md:col-span-2 space-y-2">
                              <Label>Quantity *</Label>
                              <Input
                                type="number"
                                min="0"
                                value={item.quantity || ""}
                                onChange={(e) =>
                                  updateLineItem(item.id, "quantity", Number.parseInt(e.target.value) || 0)
                                }
                                placeholder="0"
                                className={quantityError ? "border-red-500" : ""}
                              />
                              {quantityError && <p className="text-sm text-red-500">{quantityError}</p>}
                            </div>

                            {/* Price Per Bag */}
                            <div className="md:col-span-2 space-y-2">
                              <Label>Price/Bag</Label>
                              <div className="h-10 flex items-center">
                                {feedType ? (
                                  <Badge variant="outline" className="text-sm font-medium">
                                    ${feedType.pricePerBag.toFixed(2)}
                                  </Badge>
                                ) : (
                                  <span className="text-muted-foreground text-sm">-</span>
                                )}
                              </div>
                            </div>

                            {/* Total Weight */}
                            <div className="md:col-span-2 space-y-2">
                              <Label>Weight</Label>
                              <div className="h-10 flex items-center">
                                <Badge variant="secondary" className="text-sm">
                                  {totalItemWeight.toLocaleString()} KGs
                                </Badge>
                              </div>
                            </div>

                            {/* Line Total */}
                            <div className="md:col-span-2 space-y-2">
                              <Label>Line Total</Label>
                              <div className="h-10 flex items-center">
                                {itemTotal > 0 ? (
                                  <Badge variant="default" className="text-sm font-bold">
                                    ${itemTotal.toFixed(2)}
                                  </Badge>
                                ) : (
                                  <span className="text-muted-foreground text-sm">$0.00</span>
                                )}
                              </div>
                            </div>

                            {/* Remove Button */}
                            <div className="md:col-span-1 space-y-2">
                              <Label className="invisible">Remove</Label>
                              <div className="h-10 flex items-center">
                                {lineItems.length > 1 && (
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => removeLineItem(item.id)}
                                    className="text-red-600 hover:text-red-700"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                )}
                              </div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Professional Invoice Summary */}
          <Card className="bg-white border border-gray-200">
            <CardContent className="p-0 bg-white">
              {/* Invoice Header */}
              <div className="bg-gradient-to-r from-blue-600 to-blue-700 text-white p-6">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <img
                      src={COMPANY_INFO.logo || "/placeholder.svg"}
                      alt="SuperFeeds Logo"
                      className="h-12 w-auto bg-white rounded p-1"
                    />
                    <div>
                      <h2 className="text-2xl font-bold">{COMPANY_INFO.name}</h2>
                      <p className="text-blue-100">Premium Feed Solutions</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <h3 className="text-xl font-bold">ORDER QUOTE</h3>
                    <p className="text-blue-100">Quote #: {Date.now().toString().slice(-6)}</p>
                    <p className="text-blue-100">Date: {new Date().toLocaleDateString()}</p>
                  </div>
                </div>
              </div>

              {/* Company & Customer Info */}
              <div className="p-6 bg-gray-50 border-b border-gray-200">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* From */}
                  <div>
                    <h4 className="font-bold text-gray-900 mb-2">FROM:</h4>
                    <div className="text-sm space-y-1 text-gray-700">
                      <p className="font-semibold text-gray-900">{COMPANY_INFO.name}</p>
                      <p>{COMPANY_INFO.address}</p>
                      <p>{COMPANY_INFO.city}</p>
                      <p>
                        <span className="font-medium">Phone:</span> {COMPANY_INFO.phone}
                      </p>
                      <p>
                        <span className="font-medium">Email:</span> {COMPANY_INFO.email}
                      </p>
                      <p>
                        <span className="font-medium">Web:</span> {COMPANY_INFO.website}
                      </p>
                    </div>
                  </div>

                  {/* To */}
                  <div>
                    <h4 className="font-bold text-gray-900 mb-2">TO:</h4>
                    {selectedCustomer && (
                      <div className="text-sm space-y-1 text-gray-700">
                        <p className="font-semibold text-gray-900">{selectedCustomer.name}</p>
                        <p>
                          <span className="font-medium">Contact:</span> {selectedCustomer.contact}
                        </p>
                        <p>{selectedCustomer.address}</p>
                        <p>
                          <span className="font-medium">Phone:</span> {selectedCustomer.phone}
                        </p>
                        <p>
                          <span className="font-medium">Email:</span> {selectedCustomer.email}
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Delivery Info */}
                {deliveryDate && (
                  <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                    <h4 className="font-bold text-gray-900 mb-2">DELIVERY INFORMATION:</h4>
                    <p className="text-sm text-gray-700">
                      <span className="font-medium">Expected Delivery Date:</span>{" "}
                      <span className="font-semibold">{format(deliveryDate, "EEEE, MMMM do, yyyy")}</span>
                    </p>
                  </div>
                )}
              </div>

              {/* Invoice Items */}
              <div className="p-6 bg-white">
                {validLineItems.length > 0 ? (
                  <>
                    <div className="bg-white border border-gray-200 rounded-lg overflow-hidden">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-gray-100 border-b border-gray-200">
                            <TableHead className="font-bold text-gray-900">Item Description</TableHead>
                            <TableHead className="font-bold text-center text-gray-900">Qty</TableHead>
                            <TableHead className="font-bold text-center text-gray-900">Unit</TableHead>
                            <TableHead className="font-bold text-right text-gray-900">Price/Unit</TableHead>
                            <TableHead className="font-bold text-right text-gray-900">Weight (KGs)</TableHead>
                            <TableHead className="font-bold text-right text-gray-900">Line Total</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody className="bg-white">
                          {validLineItems.map((item, index) => {
                            const feedType = getFeedType(item.feedTypeId)
                            if (!feedType) return null

                            const itemWeight = item.quantity * 30
                            const itemTotal = item.quantity * feedType.pricePerBag

                            return (
                              <TableRow key={item.id} className={index % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                                <TableCell className="text-gray-900">
                                  <div>
                                    <p className="font-semibold">{feedType.name}</p>
                                    <p className="text-xs text-gray-600">Premium quality feed</p>
                                  </div>
                                </TableCell>
                                <TableCell className="text-center font-semibold text-gray-900">
                                  {item.quantity.toLocaleString()}
                                </TableCell>
                                <TableCell className="text-center text-sm text-gray-700">Bags (30kg)</TableCell>
                                <TableCell className="text-right font-semibold text-gray-900">
                                  $
                                  {feedType.pricePerBag.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </TableCell>
                                <TableCell className="text-right font-medium text-gray-900">
                                  {itemWeight.toLocaleString()}
                                </TableCell>
                                <TableCell className="text-right font-bold text-gray-900">
                                  $
                                  {itemTotal.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </TableCell>
                              </TableRow>
                            )
                          })}
                        </TableBody>
                      </Table>
                    </div>

                    {/* Invoice Totals */}
                    <div className="mt-6 border-t border-gray-200 pt-4 bg-white">
                      <div className="flex justify-end">
                        <div className="w-80 space-y-2">
                          {(() => {
                            const subtotal = validLineItems.reduce((total, item) => {
                              const feedType = getFeedType(item.feedTypeId)
                              return total + (feedType ? item.quantity * feedType.pricePerBag : 0)
                            }, 0)
                            const tax = subtotal * 0.08 // 8% tax
                            const total = subtotal + tax

                            return (
                              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                                <div className="flex justify-between py-2">
                                  <span className="font-semibold text-gray-900">Subtotal:</span>
                                  <span className="font-semibold text-gray-900">
                                    $
                                    {subtotal.toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </span>
                                </div>
                                <div className="flex justify-between py-2">
                                  <span className="font-semibold text-gray-900">Tax (8%):</span>
                                  <span className="font-semibold text-gray-900">
                                    $
                                    {tax.toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </span>
                                </div>
                                <div className="flex justify-between py-2 border-t-2 border-gray-300">
                                  <span className="text-lg font-bold text-gray-900">TOTAL:</span>
                                  <span className="text-lg font-bold text-blue-600">
                                    $
                                    {total.toLocaleString("en-US", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    })}
                                  </span>
                                </div>
                                <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                                  <div className="text-sm text-gray-700">
                                    <p>
                                      <span className="font-semibold">Total Items:</span> {totalItems}
                                    </p>
                                    <p>
                                      <span className="font-semibold">Total Weight:</span>{" "}
                                      {totalWeight.toLocaleString()} KGs
                                    </p>
                                    <p>
                                      <span className="font-semibold">Total Bags:</span>{" "}
                                      {validLineItems.reduce((sum, item) => sum + item.quantity, 0).toLocaleString()}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            )
                          })()}
                        </div>
                      </div>
                    </div>

                    {/* Terms and Notes */}
                    <div className="mt-8 pt-6 border-t border-gray-200 bg-white">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                          <h4 className="font-bold mb-2 text-gray-900">TERMS & CONDITIONS:</h4>
                          <ul className="space-y-1 text-gray-700">
                            <li className="font-medium">• Payment due within 30 days</li>
                            <li className="font-medium">• Delivery subject to weather conditions</li>
                            <li className="font-medium">• Prices valid for 30 days</li>
                            <li className="font-medium">• Quality guaranteed</li>
                          </ul>
                        </div>
                        <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                          <h4 className="font-bold mb-2 text-gray-900">NOTES:</h4>
                          <p className="text-gray-700 font-medium">
                            Thank you for choosing SuperFeeds. We appreciate your business and look forward to serving
                            your feed needs.
                          </p>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-8 text-gray-600 bg-gray-50 rounded-lg border border-gray-200">
                    <p className="font-medium">No items added to order yet</p>
                    <p className="text-sm">Add line items above to see invoice details</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
