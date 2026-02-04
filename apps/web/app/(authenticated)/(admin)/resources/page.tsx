import { listResources } from "@/features/company-resources/actions/resources";
import { ResourcesAdmin } from "@/features/company-resources/components/resources-admin";

export default async function AdminResourcesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const category =
    typeof params.category === "string" ? params.category : undefined;
  const search =
    typeof params.search === "string" ? params.search : undefined;
  const page =
    typeof params.page === "string" ? parseInt(params.page, 10) : 1;
  const limit = 50;
  const offset = (page - 1) * limit;

  const result = await listResources({
    limit,
    offset,
    category: category as
      | "policy"
      | "benefit"
      | "form"
      | "training"
      | "tool"
      | "contact"
      | "other"
      | undefined,
    search: search || null,
  });

  const data = result.success && result.data ? result.data.data : [];
  const total = result.success && result.data ? result.data.total : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">
          Company Resources
        </h1>
        <p className="text-muted-foreground">
          Manage quick links, policies, forms, and other resources for employees
        </p>
      </div>
      <ResourcesAdmin
        resources={data}
        total={total}
        currentPage={page}
        limit={limit}
        currentCategory={category || ""}
        currentSearch={search || ""}
      />
    </div>
  );
}
