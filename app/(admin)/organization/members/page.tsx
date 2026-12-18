"use client";

import * as React from "react";
import { useForm, useWatch, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "sonner";
import { Trash2, Shield, Users, MoreVertical, RefreshCw, X } from "lucide-react";

import TitlePerPage from "@/components/common/admin/TitlePerPage";
import { PageControls } from "@/components/common/PageControl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AdminTableEmptyRow,
  AdminTableSkeletonRows,
} from "@/components/common/admin/AdminTableState";

import { useCurrentUser } from "@/hooks/use-current-user";
import { 
  useOrganizationMembers, 
  useAddOrganizationMember, 
  useRemoveOrganizationMember,
  useUpdateOrganizationMemberRole 
} from "@/hooks/use-organization";
import RequireAuth from "@/components/auth/RequireAuth";
import { ORGANIZATION_ROLES } from "@/constants/roles";
import { DeleteModal } from "@/components/common/admin/DeleteModal";
import { organizationRoleBadge, organizationRoleLabel } from "@/lib/organization-display";
import { UserAvatar, UserSearch } from "@/components/user/UserSearch";
import { formatDate } from "@/lib/datetime";
import type { OrganizationMemberRow } from "@/types/organization.type";

// Form schemas
const addMemberSchema = z.object({
  userId: z.string().min(1, "Chọn người cần thêm"),
  displayName: z.string(),
  role: z.enum(["STAFF", "VET"]),
});
type AddMemberFormValues = z.infer<typeof addMemberSchema>;

// The backend lets an owner give STAFF or VET only; ownership is not handed over here.
const editRoleSchema = z.object({
  role: z.enum(["STAFF", "VET"]),
});
type EditRoleFormValues = z.infer<typeof editRoleSchema>;

function getErrorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Có lỗi xảy ra";
}


function roleBadge(role?: string) {
  return (
    <Badge variant="outline" className={organizationRoleBadge(role)}>
      {organizationRoleLabel(role)}
    </Badge>
  );
}

export default function OrganizationMembersPage() {
  const [page, setPage] = React.useState(0);
  const [size, setSize] = React.useState(10);

  // Modal Dialog states
  const [addOpen, setAddOpen] = React.useState(false);
  const [editRoleOpen, setEditRoleOpen] = React.useState(false);
  const [selectedMember, setSelectedMember] = React.useState<OrganizationMemberRow | null>(null);
  const [removeTarget, setRemoveTarget] = React.useState<OrganizationMemberRow | null>(null);

  // Auth Context
  const { data: currentUser } = useCurrentUser();
  const activeOrgId = currentUser?.organizationId;

  // Management Permission check (only OWNER can manage)
  const canManage = React.useMemo(() => {
    return currentUser?.organizationRole === ORGANIZATION_ROLES.OWNER;
  }, [currentUser?.organizationRole]);

  // Fetching data
  const membersQuery = useOrganizationMembers(activeOrgId || undefined, {
    page,
    pageSize: size,
  });

  // Mutations
  const addMemberMutation = useAddOrganizationMember();
  const updateRoleMutation = useUpdateOrganizationMemberRole();
  const removeMemberMutation = useRemoveOrganizationMember();

  // Form setups
  const addForm = useForm<AddMemberFormValues>({
    resolver: zodResolver(addMemberSchema),
    defaultValues: {
      userId: "",
      displayName: "",
      role: "STAFF",
    },
  });

  const addUserId = useWatch({ control: addForm.control, name: "userId" });
  const addDisplayName = useWatch({ control: addForm.control, name: "displayName" });

  const editForm = useForm<EditRoleFormValues>({
    resolver: zodResolver(editRoleSchema),
    defaultValues: {
      role: "STAFF",
    },
  });

  // Dialog callbacks
  const handleOpenAddDialog = React.useCallback(() => {
    addForm.reset({
      userId: "",
      displayName: "",
      role: "STAFF",
    });
    setAddOpen(true);
  }, [addForm]);

  const handleOpenEditRoleDialog = React.useCallback((member: OrganizationMemberRow) => {
    setSelectedMember(member);
    editForm.reset({
      role: member.role === "VET" ? "VET" : "STAFF",
    });
    setEditRoleOpen(true);
  }, [editForm]);

  const handleAddMemberSubmit = addForm.handleSubmit(async (values) => {
    if (!activeOrgId) return;
    try {
      await addMemberMutation.mutateAsync({
        id: activeOrgId,
        payload: {
          userId: values.userId,
          role: values.role,
        },
      });
      setAddOpen(false);
      toast.success("Đã thêm thành viên thành công");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  const handleEditRoleSubmit = editForm.handleSubmit(async (values) => {
    if (!activeOrgId || !selectedMember) return;
    try {
      await updateRoleMutation.mutateAsync({
        id: activeOrgId,
        userId: selectedMember.userId,
        payload: {
          role: values.role,
        },
      });
      setEditRoleOpen(false);
      toast.success("Cập nhật vai trò thành công");
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  });

  // Same confirmation dialog as every other destructive action in the admin.
  const handleRemoveMember = React.useCallback((member: OrganizationMemberRow) => setRemoveTarget(member), []);

  const handleConfirmRemove = React.useCallback(async () => {
    const userId = removeTarget?.userId;
    if (!activeOrgId || !userId) return;
    try {
      await removeMemberMutation.mutateAsync({ id: activeOrgId, userId });
      toast.success("Đã xóa thành viên khỏi tổ chức");
      setRemoveTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  }, [activeOrgId, removeMemberMutation, removeTarget]);

  const members = React.useMemo(() => {
    return membersQuery.data?.content ?? [];
  }, [membersQuery.data]);

  const totalPages = membersQuery.data?.totalPages ?? 1;
  const totalElements = membersQuery.data?.totalElements ?? 0;

  return (
    <RequireAuth
      allowedSystemRoles={[]}
      allowedOrganizationRoles={[
        ORGANIZATION_ROLES.OWNER,
        ORGANIZATION_ROLES.STAFF,
      ]}
    >
      <div className="space-y-6">
        <TitlePerPage
          title="Quản lý thành viên"
          description="Quản trị phân quyền thành viên và vai trò trong tổ chức."
          buttonText={canManage && activeOrgId ? "Thêm thành viên" : undefined}
          handleOpenModal={handleOpenAddDialog}
        />

        {/* Members List Table */}
        <Card className="overflow-hidden border border-border shadow-sm">
          <CardHeader className="bg-card">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Danh sách thành viên
                </CardTitle>
                <CardDescription>
                  Tổng số: {totalElements} thành viên trong tổ chức.
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                className="h-9 px-3"
                onClick={() => void membersQuery.refetch()}
                disabled={membersQuery.isRefetching}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${membersQuery.isRefetching ? 'animate-spin' : ''}`} />
                Làm mới
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/40">
                  <TableRow>
                    <TableHead className="w-1/3">Thành viên</TableHead>
                    <TableHead>Ngày tham gia</TableHead>
                    <TableHead className="w-32">Vai trò</TableHead>
                    {canManage && <TableHead className="w-20 text-right"></TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {membersQuery.isPending ? (
                    <AdminTableSkeletonRows columnCount={canManage ? 4 : 3} rowCount={4} />
                  ) : members.length === 0 ? (
                    <AdminTableEmptyRow
                      colSpan={canManage ? 4 : 3}
                      title="Chưa có thành viên nào"
                      description="Chưa có người dùng nào trực thuộc tổ chức này."
                    />
                  ) : (
                    members.map((member) => {
                      const isSelf = member.userId === currentUser?.userId;
                      // The owner is not edited or removed from this page.
                      const isOwner = member.role === ORGANIZATION_ROLES.OWNER;

                      return (
                        <TableRow key={member.userId} className="hover:bg-muted/30">
                          <TableCell className="align-middle">
                            <div className="flex items-center gap-3">
                              <UserAvatar name={member.username} />
                              <div>
                                <div className="font-semibold text-foreground flex items-center gap-1.5">
                                  @{member.username}
                                  {isSelf && (
                                    <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded font-normal">
                                      Bạn
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="align-middle text-muted-foreground text-sm">
                            {member.joinedAt ? formatDate(member.joinedAt) : "—"}
                          </TableCell>
                          <TableCell className="align-middle">
                            {roleBadge(member.role)}
                          </TableCell>
                          {canManage && (
                            <TableCell className="align-middle text-right">
                              {!isSelf && !isOwner && (
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full" aria-label={`Thao tác với @${member.username}`}>
                                      <MoreVertical className="h-4 w-4" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end">
                                    <DropdownMenuItem onClick={() => handleOpenEditRoleDialog(member)}>
                                      <Shield className="h-4 w-4 mr-2 text-muted-foreground" />
                                      Đổi vai trò
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem 
                                      onClick={() => handleRemoveMember(member)}
                                      className="text-destructive focus:text-destructive focus:bg-destructive/10"
                                    >
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Xóa thành viên
                                    </DropdownMenuItem>
                                  </DropdownMenuContent>
                                </DropdownMenu>
                              )}
                            </TableCell>
                          )}
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </div>
            <div className="py-4 border-t">
              <PageControls
                page={page}
                pageSize={size}
                totalPages={totalPages}
                totalItems={totalElements}
                onPageChange={setPage}
                onPageSizeChange={setSize}
              />
            </div>
          </CardContent>
        </Card>

        {/* Dialog Add Member */}
        <Dialog open={addOpen} onOpenChange={setAddOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Thêm thành viên</DialogTitle>
              <DialogDescription>
                Tìm người dùng theo tên hoặc tên đăng nhập, chọn họ rồi chọn vai trò trong trung tâm.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleAddMemberSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="add-member-search">Người dùng</Label>
                {addUserId ? (
                  <div className="flex items-center gap-3 rounded-xl border px-3 py-2">
                    <UserAvatar name={addDisplayName} />
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{addDisplayName}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="size-8"
                      aria-label="Chọn người khác"
                      disabled={addMemberMutation.isPending}
                      onClick={() => {
                        addForm.setValue("userId", "");
                        addForm.setValue("displayName", "");
                      }}
                    >
                      <X />
                    </Button>
                  </div>
                ) : (
                  <UserSearch
                    id="add-member-search"
                    excludeIds={members.map((m) => m.userId)}
                    onPick={(user) => {
                      addForm.setValue("userId", user.userId, { shouldValidate: true });
                      addForm.setValue("displayName", `${user.fullName || user.username} (@${user.username})`);
                    }}
                  />
                )}
                {addForm.formState.errors.userId && (
                  <p className="text-xs text-destructive">{addForm.formState.errors.userId.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="add-role">Vai trò</Label>
                <Controller
                  control={addForm.control}
                  name="role"
                  render={({ field }) => (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={addMemberMutation.isPending}
                    >
                      <SelectTrigger id="add-role">
                        <SelectValue placeholder="Chọn vai trò" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="STAFF">Nhân viên (STAFF)</SelectItem>
                        <SelectItem value="VET">Bác sĩ thú y (VET)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {addForm.formState.errors.role && (
                  <p className="text-xs text-destructive">{addForm.formState.errors.role.message}</p>
                )}
              </div>

              <DialogFooter className="mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setAddOpen(false)}
                  disabled={addMemberMutation.isPending}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={addMemberMutation.isPending}>
                  {addMemberMutation.isPending ? "Đang thêm..." : "Thêm vào tổ chức"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        {/* Dialog Edit Member Role */}
        <Dialog open={editRoleOpen} onOpenChange={setEditRoleOpen}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Thay đổi vai trò</DialogTitle>
              <DialogDescription>
                Cập nhật vai trò của thành viên <strong className="text-foreground">@{selectedMember?.username}</strong>.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleEditRoleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-role">Vai trò mới</Label>
                <Controller
                  control={editForm.control}
                  name="role"
                  render={({ field }) => (
                    <Select
                      onValueChange={field.onChange}
                      value={field.value}
                      disabled={updateRoleMutation.isPending}
                    >
                      <SelectTrigger id="edit-role">
                        <SelectValue placeholder="Chọn vai trò" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="STAFF">Nhân viên (STAFF)</SelectItem>
                        <SelectItem value="VET">Bác sĩ thú y (VET)</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
                {editForm.formState.errors.role && (
                  <p className="text-xs text-destructive">{editForm.formState.errors.role.message}</p>
                )}
              </div>

              <DialogFooter className="mt-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditRoleOpen(false)}
                  disabled={updateRoleMutation.isPending}
                >
                  Hủy
                </Button>
                <Button type="submit" disabled={updateRoleMutation.isPending}>
                  {updateRoleMutation.isPending ? "Đang lưu..." : "Xác nhận thay đổi"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>

        <DeleteModal
          open={!!removeTarget}
          onOpenChange={(open) => !open && setRemoveTarget(null)}
          title="Xóa thành viên"
          description={
            <>
              <strong className="text-foreground">{removeTarget ? `@${removeTarget.username}` : "Thành viên này"}</strong>{" "}
              sẽ rời tổ chức và mất quyền truy cập các trang quản lý của trung tâm.
            </>
          }
          confirmText="Xóa thành viên"
          confirming={removeMemberMutation.isPending}
          onConfirm={handleConfirmRemove}
        />
      </div>
    </RequireAuth>
  );
}
