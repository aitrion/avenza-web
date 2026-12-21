"use client";

import { useQuery } from "@tanstack/react-query";
import {
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  FolderTree,
  Pencil,
  Plus,
} from "lucide-react";
import type { Route } from "next";
import Link from "next/link";
import { useState, type FormEvent } from "react";

import { StatusBadge } from "@/components/data/status-badge";
import { FilterTabs } from "@/components/data/filter-tabs";
import { ConfirmDialog } from "@/components/feedback/confirm-dialog";
import { useToast } from "@/components/feedback/toast";
import { FormAlert } from "@/components/forms/form-alert";
import { SubmitButton } from "@/components/forms/submit-button";
import { TextField } from "@/components/forms/text-field";
import { PageHeader } from "@/components/layout/page-header";
import { EmptyState, LoadingState, PermissionDeniedState, QueryState } from "@/components/states";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useActiveMembership } from "@/hooks/use-active-membership";
import { useListParams } from "@/hooks/use-list-params";
import { describeApiError } from "@/lib/api";

import { catalogAccess } from "../access";
import {
  useCreateCategoryMutation,
  useReorderCategoriesMutation,
  useUpdateCategoryMutation,
} from "../hooks";
import { catalogQueries } from "../queries";
import {
  CATEGORY_STATUS_FILTERS,
  categoryNameSchema,
  reorderCategories,
  sortCategories,
  type Category,
  type CategoryStatusFilter,
} from "../schemas";
import { CatalogTabs } from "./catalog-tabs";

const STATUS_TABS = [
  { value: "active", label: "Active" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
] as const satisfies readonly { value: CategoryStatusFilter; label: string }[];

/**
 * /business/[shopId]/products/categories: the shop's categories with product
 * counts. catalog.manage adds, renames, reorders (in the Active view) and
 * archives or restores them.
 */
export function CategoriesManager({ shopId }: { shopId: string }) {
  const { notify } = useToast();
  const { membership, memberships } = useActiveMembership();
  const access = catalogAccess(membership);
  const canManage = access.canManageCatalog;
  const { params, setParams } = useListParams(
    { status: "active" as CategoryStatusFilter },
    { status: CATEGORY_STATUS_FILTERS },
  );
  const categories = useQuery({
    ...catalogQueries.categories(shopId, params.status),
    enabled: access.canViewCatalog,
  });
  const reorder = useReorderCategoriesMutation(shopId);
  const update = useUpdateCategoryMutation(shopId);
  const [renaming, setRenaming] = useState<Category | null>(null);
  const [archiving, setArchiving] = useState<Category | null>(null);

  if (memberships === undefined) return <LoadingState label="Loading shop…" rows={6} />;
  if (!membership || !access.canViewCatalog) {
    return (
      <PermissionDeniedState
        title="You can't see this shop's categories"
        action={
          <Button asChild variant="outline">
            <Link href={`/business/${shopId}` as Route}>Back to the dashboard</Link>
          </Button>
        }
      />
    );
  }

  const canReorder = canManage && params.status === "active";

  function move(list: Category[], category: Category, direction: "up" | "down") {
    const writes = reorderCategories(list, category.id, direction);
    if (writes.length === 0) return;
    reorder.mutate(writes, {
      onError: (caught) => notify(describeApiError(caught).message, { tone: "error" }),
    });
  }

  function restore(category: Category) {
    update.mutate(
      { categoryId: category.id, body: { status: "active" } },
      {
        onSuccess: (saved) => notify(`${saved.name} is active again.`),
        onError: (caught) => notify(describeApiError(caught).message, { tone: "error" }),
      },
    );
  }

  function archive() {
    if (!archiving) return;
    update.mutate(
      { categoryId: archiving.id, body: { status: "archived" } },
      {
        onSuccess: (saved) => {
          setArchiving(null);
          notify(`${saved.name} archived.`);
        },
      },
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        icon={FolderTree}
        title="Categories"
        description="Group products so staff and customers find them quickly."
      />
      <CatalogTabs shopId={shopId} current="categories" />

      {canManage ? <AddCategoryForm shopId={shopId} /> : null}

      <FilterTabs
        label="Filter categories by status"
        tabs={STATUS_TABS}
        value={params.status}
        onChange={(status) => setParams({ status })}
      />

      <QueryState
        query={categories}
        errorTitle="We couldn't load categories"
        loading={<LoadingState label="Loading categories…" rows={5} />}
        isEmpty={(list) => list.length === 0}
        empty={
          <EmptyState
            icon={FolderTree}
            title={params.status === "archived" ? "No archived categories" : "No categories yet"}
            description={
              canManage && params.status !== "archived"
                ? "Add your first category above, for example Snacks or Personal care."
                : undefined
            }
          />
        }
      >
        {(data) => {
          const list = sortCategories(data);
          return (
            <ol
              aria-label="Categories"
              aria-busy={reorder.isPending || undefined}
              className="divide-y divide-slate-100 overflow-hidden card-surface"
            >
              {list.map((category, index) => (
                <li
                  key={category.id}
                  className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="font-semibold break-words text-foreground">{category.name}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <Link
                        href={
                          `/business/${shopId}/products?categoryId=${category.id}&status=all` as Route
                        }
                        className="text-sm text-primary-dark hover:underline"
                      >
                        {category.productCount === 1
                          ? "1 product"
                          : `${category.productCount.toLocaleString("en-IN")} products`}
                      </Link>
                      {category.status === "archived" ? (
                        <StatusBadge tone="neutral" icon={Archive}>
                          Archived
                        </StatusBadge>
                      ) : null}
                    </div>
                  </div>
                  {canManage ? (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {canReorder ? (
                        <>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Move ${category.name} up`}
                            disabled={index === 0 || reorder.isPending}
                            onClick={() => move(list, category, "up")}
                          >
                            <ArrowUp aria-hidden="true" />
                          </Button>
                          <Button
                            variant="outline"
                            size="icon"
                            aria-label={`Move ${category.name} down`}
                            disabled={index === list.length - 1 || reorder.isPending}
                            onClick={() => move(list, category, "down")}
                          >
                            <ArrowDown aria-hidden="true" />
                          </Button>
                        </>
                      ) : null}
                      <Button variant="ghost" onClick={() => setRenaming(category)}>
                        <Pencil aria-hidden="true" />
                        Rename <span className="sr-only">{category.name}</span>
                      </Button>
                      {category.status === "active" ? (
                        <Button variant="ghost" onClick={() => setArchiving(category)}>
                          <Archive aria-hidden="true" />
                          Archive <span className="sr-only">{category.name}</span>
                        </Button>
                      ) : (
                        <Button
                          variant="ghost"
                          onClick={() => restore(category)}
                          disabled={update.isPending}
                        >
                          <ArchiveRestore aria-hidden="true" />
                          Restore <span className="sr-only">{category.name}</span>
                        </Button>
                      )}
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          );
        }}
      </QueryState>

      {renaming ? (
        <RenameCategoryDialog
          key={renaming.id}
          shopId={shopId}
          category={renaming}
          onClose={() => setRenaming(null)}
        />
      ) : null}

      <ConfirmDialog
        open={archiving !== null}
        onOpenChange={(open) => {
          if (!open) {
            setArchiving(null);
            update.reset();
          }
        }}
        title={`Archive ${archiving?.name ?? "this category"}?`}
        description="It's hidden when you pick a category for a product. Its products keep it until you change them, and you can restore it any time."
        confirmLabel="Archive"
        pendingLabel="Archiving…"
        destructive
        pending={update.isPending}
        error={update.isError && archiving ? describeApiError(update.error).message : null}
        onConfirm={archive}
      />
    </div>
  );
}

function AddCategoryForm({ shopId }: { shopId: string }) {
  const { notify } = useToast();
  const create = useCreateCategoryMutation(shopId);
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = categoryNameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a category name.");
      return;
    }
    setError(null);
    create.mutate(
      { name: parsed.data },
      {
        onSuccess: (category) => {
          setName("");
          notify(`${category.name} added.`);
        },
        onError: (caught) => setError(describeApiError(caught).message),
      },
    );
  }

  return (
    <form
      noValidate
      onSubmit={submit}
      aria-label="Add a category"
      className="flex flex-col gap-3 card-surface p-3 sm:flex-row sm:items-start sm:p-4"
    >
      <TextField
        id="new-category-name"
        label="New category"
        placeholder="e.g. Snacks"
        autoComplete="off"
        value={name}
        onChange={(event) => setName(event.target.value)}
        error={error ?? undefined}
        className="flex-1"
      />
      <SubmitButton pending={create.isPending} pendingLabel="Adding…" className="sm:mt-7 sm:w-auto">
        <Plus aria-hidden="true" />
        Add category
      </SubmitButton>
    </form>
  );
}

function RenameCategoryDialog({
  shopId,
  category,
  onClose,
}: {
  shopId: string;
  category: Category;
  onClose: () => void;
}) {
  const { notify } = useToast();
  const update = useUpdateCategoryMutation(shopId);
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = categoryNameSchema.safeParse(name);
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Enter a category name.");
      return;
    }
    if (parsed.data === category.name) {
      onClose();
      return;
    }
    update.mutate(
      { categoryId: category.id, body: { name: parsed.data } },
      {
        onSuccess: (saved) => {
          notify(`Renamed to ${saved.name}.`);
          onClose();
        },
        onError: (caught) => setError(describeApiError(caught).message),
      },
    );
  }

  return (
    <Dialog open onOpenChange={(open) => (!open && !update.isPending ? onClose() : undefined)}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Rename category</DialogTitle>
          <DialogDescription>Products in it show the new name straight away.</DialogDescription>
        </DialogHeader>
        <form
          noValidate
          onSubmit={submit}
          className="flex flex-col gap-5"
          aria-label="Rename category"
        >
          <TextField
            id="rename-category"
            label="Name"
            autoComplete="off"
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            error={error ?? undefined}
          />
          {update.isError && !error ? (
            <FormAlert>{describeApiError(update.error).message}</FormAlert>
          ) : null}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={update.isPending}>
              Cancel
            </Button>
            <SubmitButton pending={update.isPending} pendingLabel="Saving…" className="sm:w-auto">
              Save name
            </SubmitButton>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
