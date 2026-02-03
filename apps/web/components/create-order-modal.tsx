"use client"

import * as React from "react"
import { CalendarIcon, Plus, Search, Trash2 } from "lucide-react"
import { format } from "date-fns"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"

// Mock data for customers
const mockCustomers = [
  { id: "1", name: "Sunrise Poultry Farm", email: "contact@sunrisepoultry.com" },
  { id: "2", name: "Green Valley Farms", email: "info@greenvalley.com" },
  { id: "3", name: "Mountain Ridge Poultry", email: "orders@mountainridge.com" },
  { id: "4", name: "Coastal Farms Co-op", email: "sales@coastalcoop.com" },
  { id: "5", name: "Heritage Poultry Ranch", email: "contact@heritage.com" },
  { id: "6", name: "Golden Egg Producers", email: "orders@goldenegg.com" },
  { id: "7", name: "Riverside Poultry", email: "info@riverside.com" },
  { id: "8", name: "Valley View Farms", email: "contact@valleyview.com" },
]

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

interface CreateOrderModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function CreateOrderModal({ open, onOpenChange }: CreateOrderModalProps) {
  const [customerSearch, setCustomerSearch] = React.useState("")
  const [selectedCustomer, setSelectedCustomer] = React.useState<(typeof mockCustomers)[0] | null>(null)
  const [showCustomerDropdown, setShowCustomerDropdown] = React.useState(false)
  const [deliveryDate, setDeliveryDate] = React.useState<Date>()
  const [lineItems, setLineItems] = React.useState<LineItem[]>([{ id: "1", feedTypeId: "", quantity: 0 }])
  const [errors, setErrors] = React.useState<Record<string, string>>({})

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

  // Handle form submission
  const handleSubmit = () => {
    if (validateForm()) {
      // TODO: Implement actual order creation
      console.log("Order data:", {
        customer: selectedCustomer,
        deliveryDate,
        lineItems: getValidLineItems(),
      })
      onOpenChange(false)
    }
  }

  // Reset form when modal closes
  React.useEffect(() => {
    if (!open) {
      setCustomerSearch("")
      setSelectedCustomer(null)
      setShowCustomerDropdown(false)
      setDeliveryDate(undefined)
      setLineItems([{ id: "1", feedTypeId: "", quantity: 0 }])
      setErrors({})
    }
  }, [open])

  const { totalWeight, totalItems } = calculateTotals()
  const validLineItems = getValidLineItems()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Order</DialogTitle>
          <DialogDescription>Fill in the order details below to create a new order.</DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Order Header Information */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Customer Selection */}
            <div className="space-y-2">
              <Label htmlFor="customer">Customer *</Label>
              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="customer"
                    placeholder="Search customers..."
                    value={customerSearch}
                    onChange={(e) => handleCustomerSearchChange(e.target.value)}
                    onFocus={() => setShowCustomerDropdown(customerSearch.length > 0)}
                    className={`pl-10 ${errors.customer ? "border-red-500" : ""}`}
                  />
                </div>

                {showCustomerDropdown && (
                  <div className="absolute z-50 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-y-auto">
                    {filteredCustomers.length > 0 ? (
                      <>
                        {filteredCustomers.map((customer) => (
                          <div
                            key={customer.id}
                            className="px-4 py-2 hover:bg-gray-100 cursor-pointer"
                            onClick={() => handleCustomerSelect(customer)}
                          >
                            <div className="font-bold text-gray-900">{customer.name}</div>
                          </div>
                        ))}
                      </>
                    ) : (
                      <div className="px-4 py-3">
                        <div className="text-sm text-gray-500 mb-2">No customers found</div>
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

            {/* Delivery Date */}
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
          </div>

          <Separator />

          {/* Line Items Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium">Order Items</h3>
              <Button onClick={addLineItem} variant="outline" size="sm">
                <Plus className="h-4 w-4 mr-2" />
                Add Line Item
              </Button>
            </div>

            {errors.lineItems && <p className="text-sm text-red-500">{errors.lineItems}</p>}

            <div className="space-y-4">
              {lineItems.map((item, index) => {
                const feedType = getFeedType(item.feedTypeId)
                const totalItemWeight = item.quantity * 30
                const quantityError = errors[`quantity-${item.id}`]
                const feedTypeError = errors[`feedType-${item.id}`]

                return (
                  <Card key={item.id}>
                    <CardContent className="pt-6">
                      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
                        {/* Feed Type Selection */}
                        <div className="md:col-span-4 space-y-2">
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
                              Available: {feedType.availableBags.toLocaleString()} bags (
                              {(feedType.availableBags * 30).toLocaleString()} KGs)
                            </div>
                          )}
                        </div>

                        {/* Quantity Input */}
                        <div className="md:col-span-3 space-y-2">
                          <Label>Quantity (bags) *</Label>
                          <Input
                            type="number"
                            min="0"
                            value={item.quantity || ""}
                            onChange={(e) => updateLineItem(item.id, "quantity", Number.parseInt(e.target.value) || 0)}
                            placeholder="0"
                            className={quantityError ? "border-red-500" : ""}
                          />
                          {quantityError && <p className="text-sm text-red-500">{quantityError}</p>}
                          {item.quantity > 0 && (
                            <div className="text-sm text-muted-foreground">{item.quantity} bags (30 KGs each)</div>
                          )}
                        </div>

                        {/* Total Weight */}
                        <div className="md:col-span-3 space-y-2">
                          <Label>Total Weight</Label>
                          <div className="h-10 flex items-center">
                            <Badge variant="secondary" className="text-sm">
                              {totalItemWeight.toLocaleString()} KGs
                            </Badge>
                          </div>
                        </div>

                        {/* Remove Button */}
                        <div className="md:col-span-2 space-y-2">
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
          </div>

          <Separator />

          {/* Order Summary */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h3 className="text-lg font-medium mb-3">Order Summary</h3>

            {/* Summary Stats */}
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <div className="text-sm text-muted-foreground">Total Line Items</div>
                <div className="text-2xl font-bold">{totalItems}</div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Total Order Weight</div>
                <div className="text-2xl font-bold">{totalWeight.toLocaleString()} KGs</div>
              </div>
            </div>

            {/* Detailed Line Items Summary */}
            {validLineItems.length > 0 && (
              <div className="space-y-2">
                <h4 className="font-medium text-sm text-muted-foreground">Items in Order:</h4>
                <div className="space-y-2">
                  {validLineItems.map((item) => {
                    const feedType = getFeedType(item.feedTypeId)
                    if (!feedType) return null

                    const itemWeight = item.quantity * 30
                    const itemTotal = item.quantity * feedType.pricePerBag

                    return (
                      <div key={item.id} className="flex justify-between items-center bg-white p-3 rounded border">
                        <div className="flex-1">
                          <div className="font-medium text-sm">{feedType.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {item.quantity} bags × 30 KGs = {itemWeight.toLocaleString()} KGs
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium text-sm">${itemTotal.toLocaleString()}</div>
                          <div className="text-xs text-muted-foreground">${feedType.pricePerBag}/bag</div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Order Total */}
                <div className="border-t pt-2 mt-3">
                  <div className="flex justify-between items-center font-bold">
                    <span>Order Total:</span>
                    <span className="text-lg">
                      $
                      {validLineItems
                        .reduce((total, item) => {
                          const feedType = getFeedType(item.feedTypeId)
                          return total + (feedType ? item.quantity * feedType.pricePerBag : 0)
                        }, 0)
                        .toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit}>Create Order</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
