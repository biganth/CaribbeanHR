"use client"

import * as React from "react"
import {
  ArrowLeft,
  Edit,
  Truck,
  FileText,
  Mail,
  Phone,
  MapPin,
  Package,
  Clock,
  CheckCircle,
  XCircle,
} from "lucide-react"

import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"

// Company info (same as create order page)
const COMPANY_INFO = {
  name: "SuperFeeds",
  logo: "https://img1.wsimg.com/isteam/ip/49621da0-9e32-4b92-bd96-7e6ce9b6a7eb/blob-7172f9a.png/:/rs=w:1350,m",
  address: "1234 Feed Mill Road",
  city: "Springfield, IL 62701",
  phone: "(555) 123-FEED",
  email: "orders@superfeeds.com",
  website: "www.superfeeds.com",
}

// Mock detailed order data (in real app, this would come from API)
const getOrderDetails = (orderId: string) => {
  // This would normally be an API call
  const baseOrder = {
    id: orderId,
    orderNumber: "ORD-2024-001",
    customer: {
      name: "Sunrise Poultry Farm",
      contact: "John Anderson",
      email: "contact@sunrisepoultry.com",
      phone: "(555) 123-4567",
      address: "123 Farm Road, Springfield, IL 62701",
    },
    status: "confirmed" as const,
    priority: "high" as const,
    orderDate: "2024-01-15",
    deliveryDate: "2024-01-20",
    paymentStatus: "paid" as const,
    salesRep: "John Smith",
    lineItems: [
      {
        id: "1",
        feedType: "Starter Feed Premium",
        quantity: 300,
        pricePerBag: 25.5,
        totalPrice: 7650,
        weight: 9000, // 300 bags * 30kg
      },
      {
        id: "2",
        feedType: "Layer Feed Standard",
        quantity: 200,
        pricePerBag: 22.0,
        totalPrice: 4400,
        weight: 6000, // 200 bags * 30kg
      },
    ],
    notes: "Customer requested early morning delivery. Gate code: 1234. Contact John Anderson upon arrival.",
    deliveryInstructions: "Use main entrance, avoid the south gate during morning hours.",
    createdBy: "Sarah Johnson",
    createdAt: "2024-01-15T09:30:00Z",
    lastModified: "2024-01-16T14:22:00Z",
    modifiedBy: "Mike Davis",
  }

  // Calculate totals
  const subtotal = baseOrder.lineItems.reduce((sum, item) => sum + item.totalPrice, 0)
  const tax = subtotal * 0.08
  const total = subtotal + tax
  const totalWeight = baseOrder.lineItems.reduce((sum, item) => sum + item.weight, 0)
  const totalBags = baseOrder.lineItems.reduce((sum, item) => sum + item.quantity, 0)

  return {
    ...baseOrder,
    subtotal,
    tax,
    total,
    totalWeight,
    totalBags,
  }
}

interface OrderDetailsPageProps {
  orderId: string
  onBack: () => void
}

export function OrderDetailsPage({ orderId, onBack }: OrderDetailsPageProps) {
  const [orderStatus, setOrderStatus] = React.useState<string>("")
  const [notes, setNotes] = React.useState("")

  const orderDetails = getOrderDetails(orderId)

  React.useEffect(() => {
    setOrderStatus(orderDetails.status)
    setNotes(orderDetails.notes)
  }, [orderDetails.status, orderDetails.notes])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "delivered":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "out for delivery":
        return <Truck className="h-4 w-4 text-blue-600" />
      case "processing":
        return <Package className="h-4 w-4 text-yellow-600" />
      case "confirmed":
        return <CheckCircle className="h-4 w-4 text-emerald-600" />
      case "cancelled":
        return <XCircle className="h-4 w-4 text-red-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "delivered":
        return "bg-green-100 text-green-800 hover:bg-green-100"
      case "out for delivery":
        return "bg-blue-100 text-blue-800 hover:bg-blue-100"
      case "processing":
        return "bg-yellow-100 text-yellow-800 hover:bg-yellow-100"
      case "confirmed":
        return "bg-emerald-100 text-emerald-800 hover:bg-emerald-100"
      case "cancelled":
        return "bg-red-100 text-red-800 hover:bg-red-100"
      default:
        return "bg-gray-100 text-gray-800 hover:bg-gray-100"
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case "urgent":
        return "bg-red-100 text-red-800"
      case "high":
        return "bg-orange-100 text-orange-800"
      case "medium":
        return "bg-yellow-100 text-yellow-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const handleStatusUpdate = () => {
    // TODO: Implement status update API call
    console.log("Updating order status to:", orderStatus)
  }

  const handleNotesUpdate = () => {
    // TODO: Implement notes update API call
    console.log("Updating order notes to:", notes)
  }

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
            <h2 className="text-2xl font-bold tracking-tight">Order Details</h2>
            <p className="text-muted-foreground">
              {orderDetails.customer.name} • {new Date(orderDetails.orderDate).toLocaleDateString()} •{" "}
              {orderDetails.orderNumber}
            </p>
          </div>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline">
            <FileText className="h-4 w-4 mr-2" />
            Print Invoice
          </Button>
          <Button variant="outline">
            <Mail className="h-4 w-4 mr-2" />
            Email Customer
          </Button>
          <Button>
            <Edit className="h-4 w-4 mr-2" />
            Edit Order
          </Button>
        </div>
      </div>

      {/* Customer Information, Order Management, and Order History */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Customer Info */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>{orderDetails.customer.name}</CardTitle>
              <div className="text-right">
                <p className="text-xs text-muted-foreground mb-1">Payment Status</p>
                <Badge className="bg-green-100 text-green-800 hover:bg-green-100 font-semibold">
                  {orderDetails.paymentStatus.toUpperCase()}
                </Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">Contact Person</p>
              <p className="font-medium">{orderDetails.customer.contact}</p>
            </div>
            <div className="flex items-center space-x-2">
              <MapPin className="h-4 w-4 text-muted-foreground" />
              <p>{orderDetails.customer.address}</p>
            </div>
            <div className="flex items-center space-x-2">
              <Phone className="h-4 w-4 text-muted-foreground" />
              <p>{orderDetails.customer.phone}</p>
            </div>
            <div className="flex items-center space-x-2">
              <Mail className="h-4 w-4 text-muted-foreground" />
              <p>{orderDetails.customer.email}</p>
            </div>
          </CardContent>
        </Card>

        {/* Order Management */}
        <Card>
          <CardHeader>
            <CardTitle>Order Management</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label>Update Status</Label>
              <div className="flex space-x-2">
                <Select value={orderStatus} onValueChange={setOrderStatus}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="confirmed">Confirmed</SelectItem>
                    <SelectItem value="processing">Processing</SelectItem>
                    <SelectItem value="out for delivery">Out for Delivery</SelectItem>
                    <SelectItem value="delivered">Delivered</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                  </SelectContent>
                </Select>
                <Button onClick={handleStatusUpdate} disabled={orderStatus === orderDetails.status}>
                  Update
                </Button>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Order Notes</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes about this order..."
                rows={3}
              />
              <Button onClick={handleNotesUpdate} disabled={notes === orderDetails.notes} size="sm">
                Save Notes
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Order History */}
        <Card>
          <CardHeader>
            <CardTitle>Order History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Order Created</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(orderDetails.createdAt).toLocaleString()} by {orderDetails.createdBy}
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Order Confirmed</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(orderDetails.lastModified).toLocaleString()} by {orderDetails.modifiedBy}
                  </p>
                </div>
              </div>
              <div className="flex items-start space-x-3">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                <div className="flex-1">
                  <p className="text-sm font-medium">Payment Received</p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(orderDetails.lastModified).toLocaleString()}
                  </p>
                </div>
              </div>
            </div>

            {orderDetails.deliveryInstructions && (
              <div className="mt-6 p-3 bg-yellow-50 rounded-lg">
                <h4 className="font-medium text-sm mb-1">Delivery Instructions:</h4>
                <p className="text-sm text-muted-foreground">{orderDetails.deliveryInstructions}</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Order Items */}
      {/* Order Details Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Order Information</CardTitle>
            <div className="flex items-center space-x-2">
              <Badge className={getStatusColor(orderDetails.status)}>
                {getStatusIcon(orderDetails.status)}
                <span className="ml-1 capitalize">{orderDetails.status}</span>
              </Badge>
              <Badge className={getPriorityColor(orderDetails.priority)}>{orderDetails.priority} priority</Badge>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Order Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Order Number</p>
              <p className="text-lg font-semibold">{orderDetails.orderNumber}</p>
            </div>
            <div className="bg-green-50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Order Date</p>
              <p className="text-lg font-semibold">{new Date(orderDetails.orderDate).toLocaleDateString()}</p>
            </div>
            <div className="bg-orange-50 p-4 rounded-lg">
              <p className="text-sm text-muted-foreground">Delivery Date</p>
              <p className="text-lg font-semibold">{new Date(orderDetails.deliveryDate).toLocaleDateString()}</p>
            </div>
          </div>

          {/* Line Items Table */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Order Items</h3>
              <Dialog>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <FileText className="h-4 w-4 mr-2" />
                    View Invoice
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Invoice - {orderDetails.orderNumber}</DialogTitle>
                  </DialogHeader>

                  {/* Invoice Content */}
                  <div className="bg-white border border-gray-200 rounded-lg">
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
                          <h3 className="text-xl font-bold">ORDER INVOICE</h3>
                          <p className="text-blue-100">Order #: {orderDetails.orderNumber}</p>
                          <p className="text-blue-100">Date: {new Date(orderDetails.orderDate).toLocaleDateString()}</p>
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
                          <div className="text-sm space-y-1 text-gray-700">
                            <p className="font-semibold text-gray-900">{orderDetails.customer.name}</p>
                            <p>
                              <span className="font-medium">Contact:</span> {orderDetails.customer.contact}
                            </p>
                            <p>{orderDetails.customer.address}</p>
                            <p>
                              <span className="font-medium">Phone:</span> {orderDetails.customer.phone}
                            </p>
                            <p>
                              <span className="font-medium">Email:</span> {orderDetails.customer.email}
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* Delivery Info */}
                      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <h4 className="font-bold text-gray-900 mb-2">DELIVERY INFORMATION:</h4>
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Expected Delivery Date:</span>{" "}
                          <span className="font-semibold">
                            {new Date(orderDetails.deliveryDate).toLocaleDateString()}
                          </span>
                        </p>
                      </div>
                    </div>

                    {/* Invoice Items */}
                    <div className="p-6 bg-white">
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
                            {orderDetails.lineItems.map((item, index) => (
                              <TableRow key={item.id} className={index % 2 === 0 ? "bg-gray-50" : "bg-white"}>
                                <TableCell className="text-gray-900">
                                  <div>
                                    <p className="font-semibold">{item.feedType}</p>
                                    <p className="text-xs text-gray-600">Premium quality feed</p>
                                  </div>
                                </TableCell>
                                <TableCell className="text-center font-semibold text-gray-900">
                                  {item.quantity.toLocaleString()}
                                </TableCell>
                                <TableCell className="text-center text-sm text-gray-700">Bags (30kg)</TableCell>
                                <TableCell className="text-right font-semibold text-gray-900">
                                  $
                                  {item.pricePerBag.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </TableCell>
                                <TableCell className="text-right font-medium text-gray-900">
                                  {item.weight.toLocaleString()}
                                </TableCell>
                                <TableCell className="text-right font-bold text-gray-900">
                                  $
                                  {item.totalPrice.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Invoice Totals */}
                      <div className="mt-6 border-t border-gray-200 pt-4 bg-white">
                        <div className="flex justify-end">
                          <div className="w-80 space-y-2">
                            <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                              <div className="flex justify-between py-2">
                                <span className="font-semibold text-gray-900">Subtotal:</span>
                                <span className="font-semibold text-gray-900">
                                  $
                                  {orderDetails.subtotal.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                              <div className="flex justify-between py-2">
                                <span className="font-semibold text-gray-900">Tax (8%):</span>
                                <span className="font-semibold text-gray-900">
                                  $
                                  {orderDetails.tax.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                              <div className="flex justify-between py-2 border-t-2 border-gray-300">
                                <span className="text-lg font-bold text-gray-900">TOTAL:</span>
                                <span className="text-lg font-bold text-blue-600">
                                  $
                                  {orderDetails.total.toLocaleString("en-US", {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                </span>
                              </div>
                              <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                                <div className="text-sm text-gray-700">
                                  <p>
                                    <span className="font-semibold">Total Bags:</span>{" "}
                                    {orderDetails.totalBags.toLocaleString()}
                                  </p>
                                  <p>
                                    <span className="font-semibold">Total Weight:</span>{" "}
                                    {orderDetails.totalWeight.toLocaleString()} KGs
                                  </p>
                                  <p>
                                    <span className="font-semibold">Line Items:</span> {orderDetails.lineItems.length}
                                  </p>
                                </div>
                              </div>
                            </div>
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
                    </div>
                  </DialogContent>
              </Dialog>
            </div>

            <div className="border rounded-lg overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Feed Type</TableHead>
                    <TableHead className="text-center">Quantity</TableHead>
                    <TableHead className="text-center">Weight (KGs)</TableHead>
                    <TableHead className="text-right">Price per Bag</TableHead>
                    <TableHead className="text-right">Total Price</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orderDetails.lineItems.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium">{item.feedType}</TableCell>
                      <TableCell className="text-center">{item.quantity.toLocaleString()} bags</TableCell>
                      <TableCell className="text-center">{item.weight.toLocaleString()}</TableCell>
                      <TableCell className="text-right">
                        $
                        {item.pricePerBag.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        $
                        {item.totalPrice.toLocaleString("en-US", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Order Totals */}
            <div className="flex justify-end mt-4">
              <div className="w-80 space-y-2 bg-gray-50 p-4 rounded-lg">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-semibold">
                    $
                    {orderDetails.subtotal.toLocaleString("en-US", {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tax (8%):</span>
                  <span className="font-semibold">
                    ${orderDetails.tax.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between border-t pt-2">
                  <span className="font-bold">Total:</span>
                  <span className="font-bold text-lg">
                    $
                    {orderDetails.total.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="mt-3 pt-3 border-t text-sm text-muted-foreground">
                  <p>Total Bags: {orderDetails.totalBags.toLocaleString()}</p>
                  <p>Total Weight: {orderDetails.totalWeight.toLocaleString()} KGs</p>
                </div>
              </div>
            </div>
          </div>

          {/* Additional Order Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-semibold mb-2">Order Notes</h4>
              <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded">
                {orderDetails.notes || "No notes provided"}
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">Delivery Instructions</h4>
              <p className="text-sm text-muted-foreground bg-gray-50 p-3 rounded">
                {orderDetails.deliveryInstructions || "No special instructions"}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
