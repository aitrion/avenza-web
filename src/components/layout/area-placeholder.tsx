import { Construction } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

import { PageHeader } from "./page-header";

interface AreaPlaceholderProps {
  title: string;
  description: string;
  /** What arrives here and in which roadmap phase. */
  plannedFor: string;
  children?: ReactNode;
}

/** Body of a placeholder page: says what this area is and when it will be built. */
export function AreaPlaceholder({
  title,
  description,
  plannedFor,
  children,
}: AreaPlaceholderProps) {
  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6">
      <PageHeader title={title} description={description} />
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Construction aria-hidden="true" className="size-5 text-warning" />
            Foundation placeholder
          </CardTitle>
          <CardDescription>{plannedFor}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4 text-sm">
          {children}
          <p>
            <Link
              href="/status"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              Check the API status
            </Link>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
