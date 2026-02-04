import { listPortalResources } from "@/features/company-resources/actions/resources";
import { ResourcesGrid } from "@/features/company-resources/components/resources-grid";

export default async function PortalResourcesPage() {
  const result = await listPortalResources({});

  const data =
    result.success && result.data ? result.data.data : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Company Resources
        </h1>
        <p className="text-muted-foreground">
          Quick links to policies, forms, tools, and contacts
        </p>
      </div>
      <ResourcesGrid resources={data} />
    </div>
  );
}
