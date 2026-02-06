import { cn } from "@/lib/utils";

interface MainProps extends React.HTMLAttributes<HTMLElement> {
  fixed?: boolean;
}

export function Main({
  fixed,
  className,
  children,
  ...props
}: MainProps) {
  return (
    <main
      data-layout={fixed ? "fixed" : "auto"}
      className={cn(
        "flex-1 p-4 md:p-6 lg:p-8 min-w-0 overflow-x-auto",
        fixed && "flex grow flex-col overflow-hidden",
        className
      )}
      {...props}
    >
      {children}
    </main>
  );
}
