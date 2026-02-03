"use client"
import {
  Bird,
  Egg,
  TrendingUp,
  DollarSign,
  Package,
  Users,
  AlertTriangle,
  Calendar,
  BarChart3,
  Activity,
  ShoppingCart,
  FileText,
  Settings,
  Bell,
  Search,
  Download,
  Plus,
  Eye,
  Edit,
  ChevronDown,
  Factory,
  Truck,
  Thermometer,
  Shield,
  Wrench,
  User,
  LogOut,
  Briefcase,
  Building2,
  Clock,
  UserPlus,
  FolderOpen,
} from "lucide-react"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  SidebarFooter,
} from "@/components/ui/sidebar"

// Add the missing imports at the top of the file:
import { useState } from "react"
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar"

// Import all the component modules
import { FeedMillOverview } from "../components/feed-mill-content"
import { HatcheryOverview } from "../components/hatchery-content"
import { BreederOverview } from "../components/breeder-content"
import { BroilerOverview } from "../components/broiler-content"
import { LayerOverview } from "../components/layer-content"
import { CBFOverview } from "../components/cbf-content"
import { ProcessingOverview } from "../components/processing-content"
import { HROverview } from "../components/hr-content"
import { OrdersManagement } from "../components/orders-management"
import { DeliveriesManagement } from "../components/deliveries-management"
import { CustomersManagement } from "../components/customers-management"
import { FeedTypesManagement } from "../components/feed-types-management"
import { FormulasManagement } from "../components/formulas-management"
import { ProductionManagement } from "../components/production-management"
import { InventoryManagement } from "../components/inventory-management"
import { QualityControl } from "../components/quality-control"
import { GrainOffloading } from "../components/grain-offloading"
import { ReportsManagement } from "../components/reports-management"
import { SettingsManagement } from "../components/settings-management"

// Mock data
const flockData = [
  {
    id: 1,
    name: "Flock A",
    breed: "Rhode Island Red",
    count: 2500,
    age: "24 weeks",
    production: 92,
    health: "Excellent",
  },
  { id: 2, name: "Flock B", breed: "Leghorn", count: 3200, age: "18 weeks", production: 88, health: "Good" },
  { id: 3, name: "Flock C", breed: "Sussex", count: 1800, age: "32 weeks", production: 85, health: "Fair" },
  { id: 4, name: "Flock D", breed: "Plymouth Rock", count: 2100, age: "12 weeks", production: 0, health: "Excellent" },
]

const productionData = [
  { date: "2024-01-01", eggs: 6800, feed: 1200, mortality: 3 },
  { date: "2024-01-02", eggs: 7200, feed: 1180, mortality: 1 },
  { date: "2024-01-03", eggs: 6950, feed: 1220, mortality: 2 },
  { date: "2024-01-04", eggs: 7100, feed: 1190, mortality: 0 },
  { date: "2024-01-05", eggs: 7350, feed: 1210, mortality: 1 },
]

const inventoryData = [
  { item: "Layer Feed", current: 15000, minimum: 5000, unit: "kg", status: "Good" },
  { item: "Starter Feed", current: 3200, minimum: 2000, unit: "kg", status: "Low" },
  { item: "Vaccines", current: 150, minimum: 50, unit: "doses", status: "Good" },
  { item: "Egg Cartons", current: 800, minimum: 500, unit: "pcs", status: "Good" },
  { item: "Disinfectant", current: 25, minimum: 20, unit: "L", status: "Critical" },
]

const salesData = [
  { id: 1, customer: "Fresh Market Co.", feedType: "Grade A Eggs", quantity: 1200, amount: 3600, status: "Delivered" },
  { id: 2, customer: "Local Grocery", feedType: "Grade B Eggs", quantity: 800, amount: 2000, status: "Pending" },
  { id: 3, customer: "Restaurant Chain", feedType: "Grade A Eggs", quantity: 2000, amount: 6000, status: "Processing" },
  { id: 4, customer: "Bakery Supply", feedType: "Grade A Eggs", quantity: 600, amount: 1800, status: "Delivered" },
]

function AppSidebar({
  activeVertical,
  setActiveVertical,
  activeSection,
  setActiveSection,
}: {
  activeVertical: string
  setActiveVertical: (vertical: string) => void
  activeSection: string
  setActiveSection: (section: string) => void
}) {
  const feedMillMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "orders", title: "Orders", icon: ShoppingCart, level: 0 },
    { id: "deliveries", title: "Deliveries", icon: Truck, level: 0 },
    { id: "customers", title: "Customers", icon: Users, level: 0 },
    { id: "feed-types", title: "Feed Types", icon: Package, level: 0 },
    { id: "formulas", title: "Formulas", icon: FileText, level: 0 },
    { id: "production", title: "Feed Production", icon: Factory, level: 0 },
    { id: "inventory", title: "Inventory", icon: Package, level: 0 },
    { id: "quality", title: "Quality Control", icon: Shield, level: 0 },
    { id: "grain-offloading", title: "Grain Offloading", icon: Truck, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
  ]

  const hatcheryMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "incubation", title: "Incubation", icon: Thermometer, level: 0 },
    { id: "breeding", title: "Breeding Stock", icon: Bird, level: 0 },
    { id: "hatching", title: "Hatching Process", icon: Egg, level: 0 },
    { id: "chick-care", title: "Chick Care", icon: Activity, level: 0 },
    { id: "health", title: "Health Management", icon: Shield, level: 0 },
    { id: "environment", title: "Environment Control", icon: Thermometer, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
  ]

  const breederMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "breeding", title: "Breeding Management", icon: Bird, level: 0 },
    { id: "genetics", title: "Genetics Program", icon: Activity, level: 0 },
    { id: "reproduction", title: "Reproduction", icon: Egg, level: 0 },
    { id: "health", title: "Health Management", icon: Shield, level: 0 },
    { id: "nutrition", title: "Nutrition Program", icon: Package, level: 0 },
    { id: "performance", title: "Performance Tracking", icon: TrendingUp, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
  ]

  const broilerMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "flock", title: "Flock Management", icon: Bird, level: 0 },
    { id: "growth", title: "Growth Tracking", icon: TrendingUp, level: 0 },
    { id: "feed", title: "Feed Management", icon: Package, level: 0 },
    { id: "health", title: "Health Management", icon: Shield, level: 0 },
    { id: "environment", title: "Environment Control", icon: Thermometer, level: 0 },
    { id: "processing", title: "Processing Schedule", icon: Calendar, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
  ]

  const layerMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "flock", title: "Flock Management", icon: Bird, level: 0 },
    { id: "production", title: "Egg Production", icon: Egg, level: 0 },
    { id: "feed", title: "Feed Management", icon: Package, level: 0 },
    { id: "health", title: "Health Management", icon: Shield, level: 0 },
    { id: "quality", title: "Egg Quality Control", icon: Shield, level: 0 },
    { id: "collection", title: "Egg Collection", icon: Activity, level: 0 },
    { id: "grading", title: "Egg Grading", icon: Eye, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
  ]

  const cbfMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "inventory", title: "Raw Materials", icon: Package, level: 0 },
    { id: "blending", title: "Blending Operations", icon: Activity, level: 0 },
    { id: "mixing", title: "Mixing Process", icon: Factory, level: 0 },
    { id: "quality", title: "Quality Control", icon: Shield, level: 0 },
    { id: "packaging", title: "Packaging", icon: Package, level: 0 },
    { id: "storage", title: "Storage Management", icon: Package, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
  ]

  const processingMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "receiving", title: "Live Bird Receiving", icon: Truck, level: 0 },
    { id: "slaughter", title: "Slaughter Operations", icon: Wrench, level: 0 },
    { id: "processing", title: "Processing Lines", icon: Factory, level: 0 },
    { id: "cutting", title: "Cutting & Deboning", icon: Wrench, level: 0 },
    { id: "packaging", title: "Packaging", icon: Package, level: 0 },
    { id: "cold-storage", title: "Cold Storage", icon: Thermometer, level: 0 },
    { id: "quality", title: "Quality Control", icon: Shield, level: 0 },
    { id: "shipping", title: "Shipping", icon: Truck, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
  ]

  const hrMenuItems = [
    { id: "dashboard", title: "Dashboard", icon: BarChart3, level: 0 },
    { id: "hr_employees", title: "Employees", icon: Users, level: 0 },
    { id: "hr_departments", title: "Departments", icon: Building2, level: 0 },
    { id: "job-titles", title: "Job Titles", icon: Briefcase, level: 0 },
    { id: "time-off", title: "Time Off", icon: Clock, level: 0 },
    { id: "onboarding", title: "Onboarding", icon: UserPlus, level: 0 },
    { id: "documents", title: "Documents", icon: FolderOpen, level: 0 },
    { id: "reports", title: "Reports", icon: FileText, level: 0 },
    { id: "settings", title: "Settings", icon: Settings, level: 0 },
  ]

  const menuItems =
    activeVertical === "hr"
      ? hrMenuItems
      : activeVertical === "feedmill"
      ? feedMillMenuItems
      : activeVertical === "hatchery"
        ? hatcheryMenuItems
        : activeVertical === "breeder"
          ? breederMenuItems
          : activeVertical === "broiler"
            ? broilerMenuItems
            : activeVertical === "layer"
              ? layerMenuItems
              : activeVertical === "cbf"
                ? cbfMenuItems
                : activeVertical === "processing"
                  ? processingMenuItems
                  : hrMenuItems

  return (
    <Sidebar>
      <SidebarHeader>
        <div className="flex items-center gap-2 px-4 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
            <Bird className="h-4 w-4" />
          </div>
          <div className="grid flex-1 text-left text-sm leading-tight">
            <span className="truncate font-semibold">Poultry Pro</span>
            <span className="truncate text-xs text-muted-foreground">Poultry ERP</span>
          </div>
        </div>
        <div className="px-4 pb-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" className="w-full justify-between">
                <span>
                  {activeVertical === "hr"
                    ? "Human Resources"
                    : activeVertical === "feedmill"
                      ? "Feed Mill"
                      : activeVertical === "hatchery"
                        ? "Hatchery"
                        : activeVertical === "breeder"
                          ? "Breeder"
                          : activeVertical === "broiler"
                            ? "Broiler"
                            : activeVertical === "layer"
                              ? "Layer"
                              : activeVertical === "cbf"
                                ? "CBF"
                                : activeVertical === "processing"
                                  ? "Processing Plant"
                                  : "Human Resources"}
                </span>
                <ChevronDown className="h-4 w-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-[--radix-popper-anchor-width]">
              <DropdownMenuItem onClick={() => setActiveVertical("hr")}>
                <Users className="h-4 w-4 mr-2" />
                Human Resources
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveVertical("feedmill")}>
                <Factory className="h-4 w-4 mr-2" />
                Feed Mill
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveVertical("hatchery")}>
                <Egg className="h-4 w-4 mr-2" />
                Hatchery
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveVertical("breeder")}>
                <Bird className="h-4 w-4 mr-2" />
                Breeder
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveVertical("broiler")}>
                <Activity className="h-4 w-4 mr-2" />
                Broiler
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveVertical("layer")}>
                <Egg className="h-4 w-4 mr-2" />
                Layer
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveVertical("cbf")}>
                <Package className="h-4 w-4 mr-2" />
                CBF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setActiveVertical("processing")}>
                <Wrench className="h-4 w-4 mr-2" />
                Processing Plant
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel>Main Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map((item) => (
                <SidebarMenuItem key={item.id}>
                  <SidebarMenuButton
                    asChild
                    isActive={activeSection === item.id}
                    onClick={() => setActiveSection(item.id)}
                    className="w-full"
                  >
                    <button
                      className={`
                      w-full flex items-center gap-2 transition-all duration-200 ease-in-out
                      hover:text-brand-500
                      ${activeSection === item.id ? "text-brand-500 font-semibold" : ""}
                    `}
                      style={{ paddingLeft: `${0.5 + item.level * 0.75}rem` }}
                    >
                      <item.icon
                        className={`
                      h-4 w-4 transition-colors duration-200
                      hover:text-brand-500
                      ${activeSection === item.id ? "text-brand-500" : ""}
                    `}
                      />
                      <span
                        className={`
                      transition-colors duration-200
                      hover:text-brand-500
                      ${activeSection === item.id ? "text-brand-500" : ""}
                    `}
                      >
                        {item.title}
                      </span>
                    </button>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              isActive={activeSection === "settings"}
              onClick={() => setActiveSection("settings")}
              className="w-full"
            >
              <button
                className={`
    w-full flex items-center gap-2 transition-all duration-200 ease-in-out
    hover:text-brand-500
    ${activeSection === "settings" ? "text-brand-500 font-semibold" : ""}
  `}
              >
                <Settings
                  className={`
      h-4 w-4 transition-colors duration-200
      hover:text-brand-500
      ${activeSection === "settings" ? "text-brand-500" : ""}
    `}
                />
                <span
                  className={`
      transition-colors duration-200
      hover:text-brand-500
      ${activeSection === "settings" ? "text-brand-500" : ""}
    `}
                >
                  Settings
                </span>
              </button>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}

// Add this import at the top with other imports
import { ThemeToggle } from "@/components/theme-toggle"

// Update the DashboardHeader function
function DashboardHeader() {
  return (
    <header className="flex h-16 shrink-0 items-center gap-2 border-b px-4 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <SidebarTrigger className="-ml-1" />
      <div className="flex flex-1 items-center gap-2 min-w-0">
        <div className="relative flex-1 max-w-md min-w-0">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input type="search" placeholder="Search..." className="pl-8 w-full" />
        </div>
      </div>
      <div className="flex items-center gap-1 shrink-0">
        <Button variant="ghost" size="icon" className="h-9 w-9 hover:bg-accent">
          <Bell className="h-4 w-4 text-foreground" />
          <span className="sr-only">Notifications</span>
        </Button>
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full hover:bg-accent ml-1">
              <Avatar className="h-8 w-8">
                <AvatarImage
                  src="https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=32&h=32&fit=crop&crop=face"
                  alt="User"
                />
                <AvatarFallback className="bg-primary text-primary-foreground">JD</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            className="w-56 dropdown-content bg-popover border-border shadow-lg"
            align="end"
            forceMount
            sideOffset={5}
          >
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">John Doe</p>
                <p className="text-xs leading-none text-muted-foreground">john@poultrypro.com</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer">
              <User className="h-4 w-4 mr-2" />
              Profile
            </DropdownMenuItem>
            <DropdownMenuItem className="cursor-pointer">
              <Settings className="h-4 w-4 mr-2" />
              Settings
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="cursor-pointer">
              <LogOut className="h-4 w-4 mr-2" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}

function OverviewDashboard() {
  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Birds</CardTitle>
            <Bird className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">9,600</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+2.5%</span> from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Daily Egg Production</CardTitle>
            <Egg className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">7,350</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+5.2%</span> from yesterday
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$45,230</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+12.3%</span> from last month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Feed Efficiency</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2.1</div>
            <p className="text-xs text-muted-foreground">kg feed per dozen eggs</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Analytics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Production Overview</CardTitle>
            <CardDescription>Daily egg production and feed consumption</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] flex items-center justify-center text-muted-foreground">
              <BarChart3 className="h-16 w-16" />
              <span className="ml-2">Production Chart Placeholder</span>
            </div>
          </CardContent>
        </Card>
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Flock Health Status</CardTitle>
            <CardDescription>Current health distribution across flocks</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm">Excellent</span>
                <span className="ml-auto text-sm font-medium">65%</span>
              </div>
              <Progress value={65} className="h-2" />
              <div className="flex items-center">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mr-2"></div>
                <span className="text-sm">Good</span>
                <span className="ml-auto text-sm font-medium">25%</span>
              </div>
              <Progress value={25} className="h-2" />
              <div className="flex items-center">
                <div className="w-2 h-2 bg-orange-500 rounded-full mr-2"></div>
                <span className="text-sm">Fair</span>
                <span className="ml-auto text-sm font-medium">10%</span>
              </div>
              <Progress value={10} className="h-2" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Activity and Alerts */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <CardDescription>Latest updates from your farm operations</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-4">
                <div className="w-2 h-2 bg-green-500 rounded-full mt-2"></div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Flock A vaccination completed</p>
                  <p className="text-xs text-muted-foreground">2 hours ago</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Feed delivery scheduled</p>
                  <p className="text-xs text-muted-foreground">4 hours ago</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <div className="w-2 h-2 bg-yellow-500 rounded-full mt-2"></div>
                <div className="space-y-1">
                  <p className="text-sm font-medium">Production target achieved</p>
                  <p className="text-xs text-muted-foreground">1 day ago</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Alerts & Notifications</CardTitle>
            <CardDescription>Items requiring your attention</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-start space-x-4">
                <AlertTriangle className="h-4 w-4 text-red-500 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Low disinfectant stock</p>
                  <p className="text-xs text-muted-foreground">Critical - Order immediately</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <AlertTriangle className="h-4 w-4 text-yellow-500 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Starter feed running low</p>
                  <p className="text-xs text-muted-foreground">Order within 3 days</p>
                </div>
              </div>
              <div className="flex items-start space-x-4">
                <Calendar className="h-4 w-4 text-blue-500 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-medium">Vaccination due for Flock C</p>
                  <p className="text-xs text-muted-foreground">Scheduled for tomorrow</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function FlockManagement() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Flock Management</h2>
          <p className="text-muted-foreground">Monitor and manage your poultry flocks</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add New Flock
        </Button>
      </div>

      {/* Flock Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {flockData.map((flock) => (
          <Card key={flock.id}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg">{flock.name}</CardTitle>
                <Badge
                  variant={
                    flock.health === "Excellent" ? "default" : flock.health === "Good" ? "secondary" : "destructive"
                  }
                >
                  {flock.health}
                </Badge>
              </div>
              <CardDescription>{flock.breed}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between text-sm">
                <span>Birds:</span>
                <span className="font-medium">{flock.count.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Age:</span>
                <span className="font-medium">{flock.age}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span>Production:</span>
                <span className="font-medium">{flock.production}%</span>
              </div>
              <Progress value={flock.production} className="h-2" />
              <div className="flex gap-2 pt-2">
                <Button variant="outline" size="sm" className="flex-1">
                  <Eye className="h-3 w-3 mr-1" />
                  View
                </Button>
                <Button variant="outline" size="sm" className="flex-1">
                  <Edit className="h-3 w-3 mr-1" />
                  Edit
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detailed Flock Table */}
      <Card>
        <CardHeader>
          <CardTitle>Flock Details</CardTitle>
          <CardDescription>Comprehensive view of all flock information</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Flock Name</TableHead>
                <TableHead>Breed</TableHead>
                <TableHead>Count</TableHead>
                <TableHead>Age</TableHead>
                <TableHead>Production Rate</TableHead>
                <TableHead>Health Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {flockData.map((flock) => (
                <TableRow key={flock.id}>
                  <TableCell className="font-medium">{flock.name}</TableCell>
                  <TableCell>{flock.breed}</TableCell>
                  <TableCell>{flock.count.toLocaleString()}</TableCell>
                  <TableCell>{flock.age}</TableCell>
                  <TableCell>
                    <div className="flex items-center space-x-2">
                      <span>{flock.production}%</span>
                      <Progress value={flock.production} className="w-16 h-2" />
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        flock.health === "Excellent" ? "default" : flock.health === "Good" ? "secondary" : "destructive"
                      }
                    >
                      {flock.health}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>View Details</DropdownMenuItem>
                        <DropdownMenuItem>Edit Flock</DropdownMenuItem>
                        <DropdownMenuItem>Health Records</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600">Delete Flock</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function ProductionDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Production Management</h2>
          <p className="text-muted-foreground">Track daily production metrics and performance</p>
        </div>
        <div className="flex gap-2">
          <Select defaultValue="7days">
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">Last 7 days</SelectItem>
              <SelectItem value="30days">Last 30 days</SelectItem>
              <SelectItem value="90days">Last 90 days</SelectItem>
            </SelectContent>
          </Select>
          <Button>
            <Download className="h-4 w-4 mr-2" />
            Export Data
          </Button>
        </div>
      </div>

      {/* Production Metrics */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Today's Production</CardTitle>
            <Egg className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">7,350</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+5.2%</span> vs yesterday
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Feed Consumption</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1,210 kg</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-red-600">+2.1%</span> vs yesterday
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mortality Rate</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">0.01%</div>
            <p className="text-xs text-muted-foreground">1 bird today</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Production Efficiency</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">89.2%</div>
            <p className="text-xs text-muted-foreground">
              <span className="text-green-600">+1.5%</span> this week
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Production Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Production Trends</CardTitle>
          <CardDescription>Daily egg production and feed consumption over time</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="h-[400px] flex items-center justify-center text-muted-foreground">
            <BarChart3 className="h-16 w-16" />
            <span className="ml-2">Production Trend Chart Placeholder</span>
          </div>
        </CardContent>
      </Card>

      {/* Production Data Table */}
      <Card>
        <CardHeader>
          <CardTitle>Daily Production Records</CardTitle>
          <CardDescription>Detailed daily production data</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Eggs Produced</TableHead>
                <TableHead>Feed Consumed (kg)</TableHead>
                <TableHead>Mortality</TableHead>
                <TableHead>Efficiency %</TableHead>
                <TableHead>Grade A %</TableHead>
                <TableHead>Grade B %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {productionData.map((record, index) => (
                <TableRow key={index}>
                  <TableCell>{new Date(record.date).toLocaleDateString()}</TableCell>
                  <TableCell className="font-medium">{record.eggs.toLocaleString()}</TableCell>
                  <TableCell>{record.feed.toLocaleString()}</TableCell>
                  <TableCell>
                    <span className={record.mortality > 2 ? "text-red-600" : "text-green-600"}>{record.mortality}</span>
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{((record.eggs / 9600) * 100).toFixed(1)}%</Badge>
                  </TableCell>
                  <TableCell>85%</TableCell>
                  <TableCell>15%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function InventoryManagementOld() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Inventory Management</h2>
          <p className="text-muted-foreground">Monitor stock levels and manage supplies</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Add Item
        </Button>
      </div>

      {/* Inventory Status Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">24</div>
            <p className="text-xs text-muted-foreground">Active inventory items</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Low Stock Items</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">2</div>
            <p className="text-xs text-muted-foreground">Items below minimum level</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Critical Items</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">1</div>
            <p className="text-xs text-muted-foreground">Items requiring immediate action</p>
          </CardContent>
        </Card>
      </div>

      {/* Inventory Table */}
      <Card>
        <CardHeader>
          <CardTitle>Inventory Details</CardTitle>
          <CardDescription>Comprehensive list of all inventory items</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Item</TableHead>
                <TableHead>Current Stock</TableHead>
                <TableHead>Minimum Stock</TableHead>
                <TableHead>Unit</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {inventoryData.map((item, index) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{item.item}</TableCell>
                  <TableCell>{item.current.toLocaleString()}</TableCell>
                  <TableCell>{item.minimum.toLocaleString()}</TableCell>
                  <TableCell>{item.unit}</TableCell>
                  <TableCell>
                    <Badge
                      variant={item.status === "Good" ? "default" : item.status === "Low" ? "secondary" : "destructive"}
                    >
                      {item.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>View Details</DropdownMenuItem>
                        <DropdownMenuItem>Edit Item</DropdownMenuItem>
                        <DropdownMenuItem>Adjust Stock</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600">Remove Item</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

function SalesManagement() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Sales Management</h2>
          <p className="text-muted-foreground">Manage sales orders and track customer transactions</p>
        </div>
        <Button>
          <Plus className="h-4 w-4 mr-2" />
          Create Order
        </Button>
      </div>

      {/* Sales Overview Cards */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$12,400</div>
            <p className="text-xs text-muted-foreground">This month's revenue</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pending Orders</CardTitle>
            <ShoppingCart className="h-4 w-4 text-yellow-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">3</div>
            <p className="text-xs text-muted-foreground">Orders awaiting processing</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Order Value</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">$3,100</div>
            <p className="text-xs text-muted-foreground">Per transaction</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Customer Retention</CardTitle>
            <Users className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">85%</div>
            <p className="text-xs text-muted-foreground">Repeat customers</p>
          </CardContent>
        </Card>
      </div>

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Transactions</CardTitle>
          <CardDescription>Detailed list of all sales transactions</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Customer</TableHead>
                <TableHead>Feed Type</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {salesData.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell className="font-medium">{sale.id}</TableCell>
                  <TableCell>{sale.customer}</TableCell>
                  <TableCell>{sale.feedType}</TableCell>
                  <TableCell>{sale.quantity.toLocaleString()}</TableCell>
                  <TableCell>${sale.amount.toLocaleString()}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        sale.status === "Delivered"
                          ? "default"
                          : sale.status === "Pending"
                            ? "secondary"
                            : "destructive"
                      }
                    >
                      {sale.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" className="h-8 w-8 p-0">
                          <span className="sr-only">Open menu</span>
                          <Edit className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem>View Details</DropdownMenuItem>
                        <DropdownMenuItem>Edit Order</DropdownMenuItem>
                        <DropdownMenuItem>Track Delivery</DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem className="text-red-600">Cancel Order</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}

export default function PoultryDashboard() {
  const [activeVertical, setActiveVertical] = useState("hr")
  const [activeSection, setActiveSection] = useState("dashboard")

  const renderContent = () => {
    if (activeSection === "dashboard") {
      switch (activeVertical) {
        case "hr":
          return <HROverview />
        case "feedmill":
          return <FeedMillOverview />
        case "hatchery":
          return <HatcheryOverview />
        case "breeder":
          return <BreederOverview />
        case "broiler":
          return <BroilerOverview />
        case "layer":
          return <LayerOverview />
        case "cbf":
          return <CBFOverview />
        case "processing":
          return <ProcessingOverview />
        default:
          return <HROverview />
      }
    }

    // Handle Feed Mill specific sections
    if (activeVertical === "feedmill") {
      switch (activeSection) {
        case "orders":
          return <OrdersManagement />
        case "deliveries":
          return <DeliveriesManagement />
        case "customers":
          return <CustomersManagement />
        case "feed-types":
          return <FeedTypesManagement />
        case "formulas":
          return <FormulasManagement />
        case "production":
          return <ProductionManagement />
        case "inventory":
          return <InventoryManagement />
        case "quality":
          return <QualityControl />
        case "grain-offloading":
          return <GrainOffloading />
        case "reports":
          return <ReportsManagement />
        case "settings":
          return <SettingsManagement />
        default:
          return <FeedMillOverview />
      }
    }

    // Handle other sections for other verticals
    switch (activeSection) {
      case "flock-management":
        return <FlockManagement />
      case "production":
        return <ProductionDashboard />
      case "inventory":
        return <InventoryManagementOld />
      case "sales":
        return <SalesManagement />
      case "overview":
        return <OverviewDashboard />
      default:
        return activeVertical === "hr" ? (
          <HROverview />
        ) : activeVertical === "feedmill" ? (
          <FeedMillOverview />
        ) : activeVertical === "hatchery" ? (
          <HatcheryOverview />
        ) : activeVertical === "breeder" ? (
          <BreederOverview />
        ) : activeVertical === "broiler" ? (
          <BroilerOverview />
        ) : activeVertical === "layer" ? (
          <LayerOverview />
        ) : activeVertical === "cbf" ? (
          <CBFOverview />
        ) : activeVertical === "processing" ? (
          <ProcessingOverview />
        ) : (
          <HROverview />
        )
    }
  }

  return (
    <SidebarProvider>
      <AppSidebar
        activeVertical={activeVertical}
        setActiveVertical={setActiveVertical}
        activeSection={activeSection}
        setActiveSection={setActiveSection}
      />
      <SidebarInset className="flex flex-col min-w-0">
        <DashboardHeader />
        <main className="flex-1 space-y-4 p-4 md:p-6 lg:p-8 min-w-0 overflow-x-auto">{renderContent()}</main>
      </SidebarInset>
    </SidebarProvider>
  )
}
