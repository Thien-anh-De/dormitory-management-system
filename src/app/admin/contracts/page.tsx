"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Check,
  Copy,
  Download,
  Edit3,
  Eye,
  FileSignature,
  FileText,
  FileUp,
  Layers,
  Loader2,
  Plus,
  Printer,
  Search,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { Building, Gender, PublicRoom } from "@/lib/types";
import {
  CONTRACT_PLACEHOLDERS,
  DEFAULT_HANU_CONTRACT_HTML,
  buildContractVariables,
  openContractPrintWindow,
  renderContractHtml,
} from "@/lib/contract-render-client";

interface ContractTemplate {
  id: string;
  name: string;
  description: string;
  file_type: "HTML" | "DOCX";
  content_html: string;
  original_filename: string | null;
  is_default: boolean;
  created_at: string;
}

interface ApprovedStudentOption {
  id: string;
  student_code: string;
  full_name: string;
  gender: Gender;
  dob: string;
  room_id: string;
  rooms: {
    id: string;
    room_code: string;
    floor: number;
    price: number;
    building_id: string;
    buildings: { id: string; code: string; name: string };
  };
}

interface ContractRow {
  id: string;
  contract_code: string;
  registration_id: string;
  template_id: string | null;
  start_date: string;
  end_date: string;
  monthly_fee: number;
  deposit_amount: number;
  status: "DRAFT" | "ACTIVE" | "EXPIRED" | "TERMINATED";
  signed_at: string | null;
  notes: string;
  created_at: string;
  contract_templates: { id: string; name: string; file_type: "HTML" | "DOCX"; original_filename: string | null } | null;
  registrations: {
    id: string;
    student_code: string;
    full_name: string;
    gender: Gender;
    dob: string;
    extra_data: Record<string, unknown>;
    status: string;
    room_id: string;
    rooms: {
      id: string;
      room_code: string;
      floor: number;
      price: number;
      building_id: string;
      buildings: { id: string; code: string; name: string };
    };
    registration_waves: { id: string; name: string };
  };
}

const CONTRACT_STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  ACTIVE: { label: "Đang hiệu lực", cls: "bg-emerald-100 text-emerald-800" },
  DRAFT: { label: "Bản nháp", cls: "bg-amber-100 text-amber-800" },
  EXPIRED: { label: "Hết hạn", cls: "bg-stone-200 text-stone-700" },
  TERMINATED: { label: "Đã thanh lý", cls: "bg-red-100 text-red-800" },
};

function defaultStartEndDates() {
  const now = new Date();
  const start = now.toISOString().slice(0, 10);
  const endDate = new Date(now);
  endDate.setMonth(endDate.getMonth() + 10);
  return { start, end: endDate.toISOString().slice(0, 10) };
}

function AdminContractsInner() {
  const searchParams = useSearchParams();
  const createForParam = searchParams.get("create_for");

  const [activeTab, setActiveTab] = useState<"CONTRACTS" | "TEMPLATES">("CONTRACTS");
  const [migrationRequired, setMigrationRequired] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [toast, setToast] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const [contracts, setContracts] = useState<ContractRow[]>([]);
  const [templates, setTemplates] = useState<ContractTemplate[]>([]);
  const [students, setStudents] = useState<ApprovedStudentOption[]>([]);
  const [buildings, setBuildings] = useState<Building[]>([]);
  const [rooms, setRooms] = useState<PublicRoom[]>([]);

  // Filters
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [buildingFilter, setBuildingFilter] = useState("ALL");
  const [searchQ, setSearchQ] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  // Create Single Contract Modal
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { start: defStart, end: defEnd } = useMemo(() => defaultStartEndDates(), []);
  const [cRegId, setCRegId] = useState("");
  const [cTemplateId, setCTemplateId] = useState("");
  const [cStartDate, setCStartDate] = useState(defStart);
  const [cEndDate, setCEndDate] = useState(defEnd);
  const [cMonthlyFee, setCMonthlyFee] = useState(0);
  const [cDeposit, setCDeposit] = useState(500000);
  const [cStatus, setCStatus] = useState<"ACTIVE" | "DRAFT">("ACTIVE");
  const [cNotes, setCNotes] = useState("");

  // Bulk Create Modal
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [bScope, setBScope] = useState<"ALL_APPROVED" | "BUILDING" | "ROOM">("ALL_APPROVED");
  const [bBuildingId, setBBuildingId] = useState("");
  const [bRoomId, setBRoomId] = useState("");
  const [bTemplateId, setBTemplateId] = useState("");
  const [bStartDate, setBStartDate] = useState(defStart);
  const [bEndDate, setBEndDate] = useState(defEnd);
  const [bDeposit, setBDeposit] = useState(500000);

  // Preview & Print Modal
  const [previewContract, setPreviewContract] = useState<ContractRow | null>(null);
  const [previewTemplateId, setPreviewTemplateId] = useState<string>("");

  // Template Import Form
  const [tFile, setTFile] = useState<File | null>(null);
  const [tName, setTName] = useState("");
  const [tDesc, setTDesc] = useState("");
  const [tIsDefault, setTIsDefault] = useState(true);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Edit HTML Template Modal
  const [editTemplate, setEditTemplate] = useState<ContractTemplate | null>(null);
  const [editTplName, setEditTplName] = useState("");
  const [editTplDesc, setEditTplDesc] = useState("");
  const [editTplHtml, setEditTplHtml] = useState("");

  // Preview Template Modal
  const [previewTemplateObj, setPreviewTemplateObj] = useState<ContractTemplate | null>(null);

  const showToast = (type: "ok" | "err", text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({
      status: statusFilter,
      building_id: buildingFilter,
      q: searchQ,
    });

    const [cRes, tRes, sRes] = await Promise.all([
      fetch(`/api/admin/contracts?${params.toString()}`),
      fetch("/api/admin/contract-templates"),
      fetch("/api/admin/students?status=APPROVED"),
    ]);

    let needMig = false;
    if (cRes.ok) {
      const cj = await cRes.json();
      setContracts(cj.contracts ?? []);
      if (cj.migration_required) needMig = true;
    }
    if (tRes.ok) {
      const tj = await tRes.json();
      setTemplates(tj.templates ?? []);
      if (tj.migration_required) needMig = true;
      const defTpl = (tj.templates ?? []).find((t: ContractTemplate) => t.is_default) ?? tj.templates?.[0];
      if (defTpl) {
        setCTemplateId((prev) => prev || defTpl.id);
        setBTemplateId((prev) => prev || defTpl.id);
      }
    }
    if (sRes.ok) {
      const sj = await sRes.json();
      setStudents(sj.students ?? []);
      setBuildings(sj.buildings ?? []);
      setRooms(sj.rooms ?? []);
    }
    setMigrationRequired(needMig);
    setLoading(false);
  }, [statusFilter, buildingFilter, searchQ]);

  useEffect(() => {
    const t = setTimeout(() => {
      loadAll();
    }, 150);
    return () => clearTimeout(t);
  }, [loadAll]);

  // Auto-open Create modal when navigated with ?create_for=<reg_id>
  useEffect(() => {
    if (createForParam && students.length > 0 && !migrationRequired) {
      const st = students.find((s) => s.id === createForParam);
      if (st) {
        const t = setTimeout(() => {
          setCRegId(st.id);
          setCMonthlyFee(Number(st.rooms?.price ?? 0));
          setShowCreateModal(true);
        }, 0);
        return () => clearTimeout(t);
      }
    }
  }, [createForParam, students, migrationRequired]);

  const defaultTemplate = useMemo(
    () => templates.find((t) => t.is_default) ?? templates[0] ?? null,
    [templates]
  );

  const kpi = useMemo(() => {
    const active = contracts.filter((c) => c.status === "ACTIVE").length;
    const draft = contracts.filter((c) => c.status === "DRAFT").length;
    const closed = contracts.filter((c) => c.status === "TERMINATED" || c.status === "EXPIRED").length;
    return { total: contracts.length, active, draft, closed };
  }, [contracts]);

  function getContractHtmlForPrint(c: ContractRow, overrideTemplateId?: string): string {
    const tplId = overrideTemplateId || c.template_id || defaultTemplate?.id;
    const tpl = templates.find((t) => t.id === tplId);
    const vars = buildContractVariables({
      contract_code: c.contract_code,
      start_date: c.start_date,
      end_date: c.end_date,
      monthly_fee: Number(c.monthly_fee ?? 0),
      deposit_amount: Number(c.deposit_amount ?? 0),
      signed_at: c.signed_at,
      notes: c.notes,
      registration: c.registrations,
    });
    return renderContractHtml(tpl?.content_html ?? DEFAULT_HANU_CONTRACT_HTML, vars);
  }

  function handleBatchPrint() {
    const picked = contracts.filter((c) => selectedIds.has(c.id));
    if (picked.length === 0) return;
    const pages = picked.map((c) => getContractHtmlForPrint(c));
    openContractPrintWindow(pages, `In ${picked.length} Hợp đồng KTX HANU`);
  }

  async function handleCreateSingle(e: React.FormEvent) {
    e.preventDefault();
    if (!cRegId) return;
    setSubmitting(true);
    const res = await fetch("/api/admin/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "SINGLE",
        registration_id: cRegId,
        template_id: cTemplateId || null,
        start_date: cStartDate,
        end_date: cEndDate,
        monthly_fee: Number(cMonthlyFee),
        deposit_amount: Number(cDeposit),
        status: cStatus,
        notes: cNotes,
      }),
    });
    const j = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      showToast("err", j.error ?? "Không thể tạo hợp đồng.");
      return;
    }
    showToast("ok", `Đã tạo hợp đồng ${j.contract?.contract_code ?? ""} thành công!`);
    setShowCreateModal(false);
    setCNotes("");
    await loadAll();
  }

  async function handleCreateBulk(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    const res = await fetch("/api/admin/contracts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        mode: "BULK",
        scope: bScope,
        building_id: bScope === "BUILDING" ? bBuildingId : undefined,
        room_id: bScope === "ROOM" ? bRoomId : undefined,
        template_id: bTemplateId || null,
        start_date: bStartDate,
        end_date: bEndDate,
        deposit_amount: Number(bDeposit),
        status: "ACTIVE",
      }),
    });
    const j = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      showToast("err", j.error ?? "Không thể tạo hợp đồng hàng loạt.");
      return;
    }
    showToast("ok", `Đã tạo tự động ${j.created_count} hợp đồng mới!`);
    setShowBulkModal(false);
    await loadAll();
  }

  async function handleUpdateContractStatus(id: string, status: ContractRow["status"]) {
    const res = await fetch("/api/admin/contracts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      showToast("ok", "Đã cập nhật trạng thái hợp đồng.");
      await loadAll();
    } else {
      showToast("err", "Không thể cập nhật trạng thái.");
    }
  }

  async function handleDeleteContract(c: ContractRow) {
    if (!confirm(`Xóa hợp đồng ${c.contract_code} của ${c.registrations.full_name}?`)) return;
    const res = await fetch(`/api/admin/contracts?id=${c.id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("ok", `Đã xóa hợp đồng ${c.contract_code}.`);
      await loadAll();
    }
  }

  async function handleImportTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!tFile) {
      showToast("err", "Vui lòng chọn file mẫu (.docx, .html hoặc .txt).");
      return;
    }
    setSubmitting(true);
    const fd = new FormData();
    fd.append("file", tFile);
    fd.append("name", tName.trim() || tFile.name.replace(/\.[^/.]+$/, ""));
    fd.append("description", tDesc.trim());
    fd.append("is_default", String(tIsDefault));

    const res = await fetch("/api/admin/contract-templates", {
      method: "POST",
      body: fd,
    });
    const j = await res.json();
    setSubmitting(false);
    if (!res.ok) {
      showToast("err", j.error ?? "Import mẫu hợp đồng thất bại.");
      return;
    }
    showToast("ok", `Đã import mẫu "${j.template?.name}" thành công!`);
    setTFile(null);
    setTName("");
    setTDesc("");
    await loadAll();
  }

  async function handleSetDefaultTemplate(id: string) {
    const res = await fetch("/api/admin/contract-templates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, is_default: true }),
    });
    if (res.ok) {
      showToast("ok", "Đã đặt làm mẫu hợp đồng mặc định.");
      await loadAll();
    }
  }

  async function handleSaveEditTemplate(e: React.FormEvent) {
    e.preventDefault();
    if (!editTemplate) return;
    setSubmitting(true);
    const res = await fetch("/api/admin/contract-templates", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: editTemplate.id,
        name: editTplName,
        description: editTplDesc,
        content_html: editTplHtml,
      }),
    });
    setSubmitting(false);
    if (res.ok) {
      showToast("ok", "Đã lưu chỉnh sửa mẫu hợp đồng.");
      setEditTemplate(null);
      await loadAll();
    } else {
      showToast("err", "Không thể lưu mẫu.");
    }
  }

  async function handleDeleteTemplate(tpl: ContractTemplate) {
    if (!confirm(`Xóa mẫu hợp đồng "${tpl.name}"?`)) return;
    const res = await fetch(`/api/admin/contract-templates?id=${tpl.id}`, { method: "DELETE" });
    if (res.ok) {
      showToast("ok", "Đã xóa mẫu hợp đồng.");
      await loadAll();
    }
  }

  const copyPlaceholder = (key: string) => {
    navigator.clipboard.writeText(`{${key}}`);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const previewTemplateObjSelected = templates.find((t) => t.id === previewTemplateId) ?? defaultTemplate;

  const inputClass =
    "min-h-[44px] w-full rounded-2xl border border-black/15 bg-[#f6f5f2] px-3.5 text-[15px] font-medium focus:border-[#c8102e] focus:bg-white focus:outline-none";

  return (
    <div className="space-y-6 pb-24">
      {/* Toast */}
      {toast && (
        <div
          className={`fixed right-5 top-20 z-50 animate-fade-up rounded-2xl px-5 py-3.5 text-sm font-extrabold shadow-2xl ${
            toast.type === "ok" ? "bg-emerald-600 text-white" : "bg-[#c8102e] text-white"
          }`}
        >
          {toast.text}
        </div>
      )}

      {/* Migration Notice */}
      {migrationRequired && (
        <div className="rounded-3xl border-2 border-amber-300 bg-amber-50 p-5 text-amber-950">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            <div className="space-y-1 text-sm">
              <p className="text-base font-extrabold">Cần chạy SQL Migration 004 trên Supabase để kích hoạt module Hợp đồng</p>
              <p>
                Mở <strong>Supabase Dashboard → SQL Editor</strong>, dán toàn bộ nội dung file{" "}
                <code className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono font-bold">
                  supabase/migrations/004_contracts_and_room_transfer.sql
                </code>{" "}
                và bấm <strong>Run</strong>, sau đó tải lại trang này.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#111114]">
            Quản lý Hợp đồng Nội trú KTX
          </h1>
          <p className="mt-1 text-[15px] text-stone-500">
            Quản lý hợp đồng sinh viên, import mẫu Word (.docx) / HTML và in hàng loạt khổ A4 tự động điền dữ liệu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={migrationRequired}
            onClick={() => setShowCreateModal(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#c8102e] px-4 text-sm font-extrabold text-white shadow-md shadow-red-600/20 hover:bg-[#a50d26] disabled:opacity-50 transition"
          >
            <Plus className="h-4 w-4" /> Tạo hợp đồng
          </button>

          <button
            type="button"
            disabled={migrationRequired}
            onClick={() => setShowBulkModal(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl bg-[#111114] px-4 text-sm font-extrabold text-white hover:bg-stone-800 disabled:opacity-50 transition"
          >
            <Layers className="h-4 w-4" /> Tạo hàng loạt
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("TEMPLATES")}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-[#c8102e] bg-white px-4 text-sm font-extrabold text-[#c8102e] hover:bg-red-50 transition"
          >
            <FileUp className="h-4 w-4" /> Import mẫu hợp đồng
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-2xl bg-white p-1.5 border border-black/10 shadow-xs">
        <button
          type="button"
          onClick={() => setActiveTab("CONTRACTS")}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold transition ${
            activeTab === "CONTRACTS" ? "bg-[#111114] text-white" : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <FileSignature className="h-4 w-4" /> Danh sách Hợp đồng ({contracts.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("TEMPLATES")}
          className={`inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-extrabold transition ${
            activeTab === "TEMPLATES" ? "bg-[#c8102e] text-white" : "text-stone-600 hover:bg-stone-100"
          }`}
        >
          <FileUp className="h-4 w-4" /> Mẫu Hợp đồng & Import ({templates.length})
        </button>
      </div>

      {activeTab === "CONTRACTS" ? (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <div className="bento-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-extrabold uppercase text-stone-400">Tổng hợp đồng</p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-[#111114]">{kpi.total}</p>
            </div>
            <div className="bento-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-extrabold uppercase text-stone-400">Đang hiệu lực</p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-emerald-600">{kpi.active}</p>
            </div>
            <div className="bento-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-extrabold uppercase text-stone-400">Bản nháp</p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-amber-600">{kpi.draft}</p>
            </div>
            <div className="bento-card rounded-3xl p-4 sm:p-5">
              <p className="text-xs font-extrabold uppercase text-stone-400">Đã thanh lý / Hết hạn</p>
              <p className="mt-1 font-mono text-3xl font-extrabold text-stone-500">{kpi.closed}</p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="bento-card grid grid-cols-1 gap-3 rounded-3xl p-4 sm:grid-cols-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={searchQ}
                onChange={(e) => setSearchQ(e.target.value)}
                placeholder="Tìm số HĐ, MSSV, họ tên, phòng..."
                className={inputClass + " pl-10"}
              />
            </div>
            <select value={buildingFilter} onChange={(e) => setBuildingFilter(e.target.value)} className={inputClass}>
              <option value="ALL">Tất cả tòa nhà</option>
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.code})
                </option>
              ))}
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className={inputClass}>
              <option value="ALL">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang hiệu lực</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="TERMINATED">Đã thanh lý</option>
              <option value="EXPIRED">Hết hạn</option>
            </select>
          </div>

          {/* Contracts Table */}
          <div className="bento-card overflow-x-auto rounded-3xl">
            {loading ? (
              <div className="flex items-center justify-center p-14 text-stone-500 font-semibold">
                <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#c8102e]" /> Đang tải danh sách hợp đồng...
              </div>
            ) : contracts.length === 0 ? (
              <div className="p-14 text-center text-stone-500">
                <FileSignature className="mx-auto mb-3 h-10 w-10 text-stone-300" />
                <p className="text-base font-bold text-[#111114]">Chưa có hợp đồng nào</p>
                <p className="mt-1 text-sm">
                  Bấm <strong>Tạo hợp đồng</strong> hoặc <strong>Tạo hàng loạt</strong> để sinh hợp đồng cho sinh viên đã duyệt.
                </p>
              </div>
            ) : (
              <table className="w-full text-left text-[15px]">
                <thead className="border-b border-black/10 bg-[#111114] text-xs font-extrabold uppercase tracking-wider text-white">
                  <tr>
                    <th className="px-4 py-4">
                      <input
                        type="checkbox"
                        checked={selectedIds.size === contracts.length && contracts.length > 0}
                        onChange={(e) =>
                          setSelectedIds(e.target.checked ? new Set(contracts.map((c) => c.id)) : new Set())
                        }
                        className="h-4 w-4 rounded accent-[#c8102e] cursor-pointer"
                      />
                    </th>
                    <th className="px-4 py-4">Số Hợp đồng</th>
                    <th className="px-4 py-4">Sinh viên</th>
                    <th className="px-4 py-4">Phòng / Tòa</th>
                    <th className="px-4 py-4">Thời hạn</th>
                    <th className="px-4 py-4">Phí / Cọc</th>
                    <th className="px-4 py-4">Trạng thái</th>
                    <th className="px-4 py-4 text-right">In / Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-black/6">
                  {contracts.map((c) => {
                    const st = CONTRACT_STATUS_BADGE[c.status] ?? { label: c.status, cls: "bg-stone-100 text-stone-700" };
                    const hasDocx = c.contract_templates?.file_type === "DOCX";
                    return (
                      <tr key={c.id} className="hover:bg-[#f6f5f2]/70 transition">
                        <td className="px-4 py-3.5">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(c.id)}
                            onChange={() =>
                              setSelectedIds((prev) => {
                                const next = new Set(prev);
                                if (next.has(c.id)) next.delete(c.id);
                                else next.add(c.id);
                                return next;
                              })
                            }
                            className="h-4 w-4 rounded accent-[#c8102e] cursor-pointer"
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-mono text-sm font-extrabold text-[#111114]">{c.contract_code}</p>
                          <p className="text-xs text-stone-500">Ký: {c.signed_at ?? "—"}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-extrabold text-[#111114]">{c.registrations.full_name}</p>
                          <p className="font-mono text-xs font-semibold text-stone-500">{c.registrations.student_code}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-mono font-extrabold text-[#c8102e]">{c.registrations.rooms.room_code}</span>
                          <p className="text-xs font-medium text-stone-500">{c.registrations.rooms.buildings.name}</p>
                        </td>
                        <td className="px-4 py-3.5 font-mono text-xs font-semibold text-stone-600">
                          <div>{c.start_date}</div>
                          <div>→ {c.end_date}</div>
                        </td>
                        <td className="px-4 py-3.5 text-xs font-semibold">
                          <div className="text-[#111114] font-bold">
                            {Number(c.monthly_fee).toLocaleString("vi-VN")}đ/tháng
                          </div>
                          <div className="text-stone-500">Cọc: {Number(c.deposit_amount).toLocaleString("vi-VN")}đ</div>
                        </td>
                        <td className="px-4 py-3.5">
                          <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-extrabold ${st.cls}`}>
                            {st.label}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap space-x-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewContract(c);
                              setPreviewTemplateId(c.template_id ?? defaultTemplate?.id ?? "");
                            }}
                            className="inline-flex items-center gap-1 rounded-xl bg-[#111114] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#c8102e] transition"
                          >
                            <Printer className="h-3.5 w-3.5" /> Xem & In
                          </button>

                          {hasDocx && (
                            <a
                              href={`/api/admin/contracts/${c.id}/export`}
                              className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-extrabold text-blue-700 hover:bg-blue-100"
                              title="Tải file Word (.docx) đã điền sẵn thông tin"
                            >
                              <Download className="h-3.5 w-3.5" /> .docx
                            </a>
                          )}

                          {c.status !== "TERMINATED" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateContractStatus(c.id, c.status === "DRAFT" ? "ACTIVE" : "TERMINATED")
                              }
                              className="rounded-xl border border-black/12 bg-white px-2.5 py-1.5 text-xs font-bold text-stone-700 hover:bg-stone-100"
                            >
                              {c.status === "DRAFT" ? "Kích hoạt" : "Thanh lý"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => handleDeleteContract(c)}
                            className="rounded-xl p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                            title="Xóa hợp đồng"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {/* Floating Batch Print Bar */}
          {selectedIds.size > 0 && (
            <div className="fixed bottom-5 left-1/2 z-30 -translate-x-1/2 animate-fade-up rounded-2xl border border-white/15 bg-[#111114] px-5 py-3.5 text-white shadow-2xl">
              <div className="flex flex-wrap items-center gap-3">
                <span className="rounded-xl bg-[#c8102e] px-3 py-1 text-sm font-extrabold">
                  Đã chọn {selectedIds.size} hợp đồng
                </span>
                <button
                  type="button"
                  onClick={handleBatchPrint}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-extrabold text-white hover:bg-emerald-500"
                >
                  <Printer className="h-4 w-4" /> In hàng loạt (A4)
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedIds(new Set())}
                  className="rounded-xl border border-white/20 px-3.5 py-2 text-sm font-bold text-white/80 hover:bg-white/10"
                >
                  Bỏ chọn
                </button>
              </div>
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: TEMPLATES & IMPORT */
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Import Form + Template List */}
          <div className="space-y-6 lg:col-span-7">
            {/* Import Card */}
            <form onSubmit={handleImportTemplate} className="bento-card rounded-3xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-[#111114]">Import Mẫu Hợp đồng từ máy tính</h2>
                  <p className="text-sm text-stone-500">
                    Hỗ trợ file <strong>Word (.docx)</strong>, <strong>.html</strong> hoặc <strong>.txt</strong>. Khi in hoặc xuất .docx hệ thống tự động điền thông tin sinh viên vào các biến <code className="font-mono text-[#c8102e]">{`{ho_ten}`}</code>.
                  </p>
                </div>
                <a
                  href="/api/admin/contract-templates/sample"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-600 bg-emerald-50 px-3.5 py-2 text-xs font-extrabold text-emerald-800 hover:bg-emerald-100 transition"
                >
                  <Download className="h-4 w-4" /> Tải file Word mẫu (.docx)
                </a>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Tên mẫu hợp đồng</label>
                  <input
                    value={tName}
                    onChange={(e) => setTName(e.target.value)}
                    placeholder="VD: Mẫu HĐ KTX HANU 2026-2027"
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Mô tả ngắn</label>
                  <input
                    value={tDesc}
                    onChange={(e) => setTDesc(e.target.value)}
                    placeholder="VD: Dùng cho sinh viên đại học chính quy"
                    className={inputClass}
                  />
                </div>
              </div>

              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-[#f6f5f2] px-4 py-6 text-center cursor-pointer hover:border-[#c8102e] hover:bg-red-50/30 transition">
                <FileUp className="h-8 w-8 text-[#c8102e]" />
                <p className="mt-2 text-sm font-extrabold text-[#111114]">
                  {tFile ? `Đã chọn: ${tFile.name} (${Math.round(tFile.size / 1024)} KB)` : "Bấm để chọn file mẫu (.docx, .html, .txt)"}
                </p>
                <p className="mt-0.5 text-xs text-stone-500">Tối đa 5MB · Giữ nguyên định dạng Word khi xuất .docx</p>
                <input
                  type="file"
                  accept=".docx,.html,.htm,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0] ?? null;
                    setTFile(f);
                    if (f && !tName) setTName(f.name.replace(/\.[^/.]+$/, ""));
                  }}
                />
              </label>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-sm font-bold text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={tIsDefault}
                    onChange={(e) => setTIsDefault(e.target.checked)}
                    className="h-4 w-4 rounded accent-[#c8102e]"
                  />
                  Đặt làm mẫu mặc định khi tạo & in hợp đồng
                </label>

                <button
                  type="submit"
                  disabled={submitting || !tFile || migrationRequired}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#c8102e] px-5 text-sm font-extrabold text-white shadow-md hover:bg-[#a50d26] disabled:opacity-50 transition"
                >
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileUp className="h-4 w-4" />}
                  Import mẫu ngay
                </button>
              </div>
            </form>

            {/* Saved Templates List */}
            <div className="bento-card rounded-3xl p-6 space-y-4">
              <h2 className="text-lg font-extrabold text-[#111114]">Danh sách mẫu đã lưu ({templates.length})</h2>
              {templates.length === 0 ? (
                <p className="text-sm text-stone-500">Chưa có mẫu hợp đồng nào.</p>
              ) : (
                <div className="space-y-3">
                  {templates.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-black/10 bg-[#f6f5f2] p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <FileText className="h-4 w-4 text-[#c8102e] shrink-0" />
                          <p className="font-extrabold text-[#111114] truncate">{tpl.name}</p>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold ${
                              tpl.file_type === "DOCX" ? "bg-blue-100 text-blue-800" : "bg-stone-200 text-stone-700"
                            }`}
                          >
                            {tpl.file_type === "DOCX" ? "Word .docx" : "HTML"}
                          </span>
                          {tpl.is_default && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-extrabold text-amber-800">
                              <Star className="h-3 w-3 fill-amber-500 text-amber-500" /> Mặc định
                            </span>
                          )}
                        </div>
                        {tpl.description && <p className="mt-1 text-xs text-stone-500">{tpl.description}</p>}
                        {tpl.original_filename && (
                          <p className="mt-0.5 font-mono text-[11px] text-stone-400">File gốc: {tpl.original_filename}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewTemplateObj(tpl)}
                          className="inline-flex items-center gap-1 rounded-xl border border-black/12 bg-white px-3 py-1.5 text-xs font-bold text-[#111114] hover:bg-stone-100"
                        >
                          <Eye className="h-3.5 w-3.5" /> Xem
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setEditTemplate(tpl);
                            setEditTplName(tpl.name);
                            setEditTplDesc(tpl.description);
                            setEditTplHtml(tpl.content_html);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl border border-black/12 bg-white px-3 py-1.5 text-xs font-bold text-[#111114] hover:bg-stone-100"
                        >
                          <Edit3 className="h-3.5 w-3.5" /> Sửa HTML
                        </button>
                        {!tpl.is_default && (
                          <button
                            type="button"
                            onClick={() => handleSetDefaultTemplate(tpl.id)}
                            className="rounded-xl bg-[#111114] px-3 py-1.5 text-xs font-extrabold text-white hover:bg-[#c8102e]"
                          >
                            Đặt mặc định
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl)}
                          className="rounded-xl p-1.5 text-stone-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Placeholders Cheatsheet */}
          <div className="lg:col-span-5">
            <div className="bento-card sticky top-24 rounded-3xl p-6 space-y-4">
              <div>
                <h2 className="text-lg font-extrabold text-[#111114]">Biến tự động trong mẫu hợp đồng</h2>
                <p className="mt-1 text-sm text-stone-500">
                  Khi soạn file Word (.docx) hoặc HTML, hãy chèn các mã bên dưới (bấm để copy). Hệ thống hỗ trợ cả{" "}
                  <code className="font-mono text-[#c8102e]">{`{ten_bien}`}</code> và{" "}
                  <code className="font-mono text-[#c8102e]">{`{{ten_bien}}`}</code>.
                </p>
              </div>

              <div className="max-h-[540px] space-y-1.5 overflow-y-auto pr-1">
                {CONTRACT_PLACEHOLDERS.map((p) => (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => copyPlaceholder(p.key)}
                    className="flex w-full items-center justify-between gap-2 rounded-xl border border-black/8 bg-[#f6f5f2] px-3 py-2 text-left hover:border-[#c8102e] hover:bg-white transition"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-xs font-extrabold text-[#c8102e]">{`{${p.key}}`}</span>
                      <p className="text-xs font-semibold text-stone-600 truncate">{p.label}</p>
                    </div>
                    <span className="shrink-0 text-stone-400">
                      {copiedKey === p.key ? <Check className="h-4 w-4 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Create Single Contract */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateSingle}
            className="animate-fade-up w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="obsidian-mesh flex items-center justify-between px-6 py-4 text-white">
              <h3 className="text-lg font-extrabold">Tạo Hợp đồng Nội trú</h3>
              <button type="button" onClick={() => setShowCreateModal(false)} className="rounded-xl bg-white/10 p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Sinh viên (Đã duyệt)</label>
                <select
                  required
                  value={cRegId}
                  onChange={(e) => {
                    const id = e.target.value;
                    setCRegId(id);
                    const st = students.find((s) => s.id === id);
                    if (st) setCMonthlyFee(Number(st.rooms?.price ?? 0));
                  }}
                  className={inputClass}
                >
                  <option value="">-- Chọn sinh viên --</option>
                  {students.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.student_code} — {s.full_name} (Phòng {s.rooms.room_code})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Mẫu hợp đồng áp dụng</label>
                <select value={cTemplateId} onChange={(e) => setCTemplateId(e.target.value)} className={inputClass}>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.file_type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Ngày bắt đầu</label>
                  <input type="date" required value={cStartDate} onChange={(e) => setCStartDate(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Ngày kết thúc</label>
                  <input type="date" required value={cEndDate} onChange={(e) => setCEndDate(e.target.value)} className={inputClass} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Tiền phòng / tháng (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    required
                    value={cMonthlyFee}
                    onChange={(e) => setCMonthlyFee(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Tiền đặt cọc (VNĐ)</label>
                  <input
                    type="number"
                    min={0}
                    step={10000}
                    value={cDeposit}
                    onChange={(e) => setCDeposit(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Trạng thái</label>
                  <select value={cStatus} onChange={(e) => setCStatus(e.target.value as "ACTIVE" | "DRAFT")} className={inputClass}>
                    <option value="ACTIVE">Đang hiệu lực</option>
                    <option value="DRAFT">Bản nháp</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Ghi chú</label>
                  <input value={cNotes} onChange={(e) => setCNotes(e.target.value)} placeholder="Tùy chọn..." className={inputClass} />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#c8102e] text-[15px] font-extrabold text-white shadow-md hover:bg-[#a50d26] disabled:opacity-60 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Tạo hợp đồng ngay
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Bulk Create Contracts */}
      {showBulkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleCreateBulk}
            className="animate-fade-up w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="obsidian-mesh flex items-center justify-between px-6 py-4 text-white">
              <h3 className="text-lg font-extrabold">Tạo Hợp đồng Hàng loạt</h3>
              <button type="button" onClick={() => setShowBulkModal(false)} className="rounded-xl bg-white/10 p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-3.5">
              <p className="rounded-2xl bg-[#f6f5f2] p-3 text-xs font-semibold text-stone-600">
                Hệ thống tự động tạo hợp đồng cho các sinh viên <strong>Đã duyệt</strong> chưa có hợp đồng hiệu lực, lấy đúng giá phòng hiện tại của từng sinh viên.
              </p>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Phạm vi áp dụng</label>
                <select
                  value={bScope}
                  onChange={(e) => setBScope(e.target.value as "ALL_APPROVED" | "BUILDING" | "ROOM")}
                  className={inputClass}
                >
                  <option value="ALL_APPROVED">Tất cả sinh viên đang lưu trú (chưa có HĐ)</option>
                  <option value="BUILDING">Theo Tòa nhà</option>
                  <option value="ROOM">Theo Phòng cụ thể</option>
                </select>
              </div>

              {bScope === "BUILDING" && (
                <select required value={bBuildingId} onChange={(e) => setBBuildingId(e.target.value)} className={inputClass}>
                  <option value="">-- Chọn tòa nhà --</option>
                  {buildings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code})
                    </option>
                  ))}
                </select>
              )}

              {bScope === "ROOM" && (
                <select required value={bRoomId} onChange={(e) => setBRoomId(e.target.value)} className={inputClass}>
                  <option value="">-- Chọn phòng --</option>
                  {rooms
                    .filter((r) => r.current_count > 0)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        Phòng {r.room_code} ({r.current_count} SV)
                      </option>
                    ))}
                </select>
              )}

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Mẫu hợp đồng</label>
                <select value={bTemplateId} onChange={(e) => setBTemplateId(e.target.value)} className={inputClass}>
                  {templates.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.file_type})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Ngày bắt đầu</label>
                  <input type="date" required value={bStartDate} onChange={(e) => setBStartDate(e.target.value)} className={inputClass} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Ngày kết thúc</label>
                  <input type="date" required value={bEndDate} onChange={(e) => setBEndDate(e.target.value)} className={inputClass} />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-extrabold uppercase text-stone-500">Tiền đặt cọc mặc định (VNĐ)</label>
                <input
                  type="number"
                  min={0}
                  step={10000}
                  value={bDeposit}
                  onChange={(e) => setBDeposit(Number(e.target.value))}
                  className={inputClass}
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#111114] text-[15px] font-extrabold text-white shadow-md hover:bg-[#c8102e] disabled:opacity-60 transition"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Sinh hợp đồng hàng loạt
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Preview & Print Contract */}
      {previewContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-fade-up flex h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="obsidian-mesh flex flex-wrap items-center justify-between gap-3 px-6 py-4 text-white">
              <div>
                <p className="font-mono text-xs text-white/65">{previewContract.contract_code}</p>
                <h3 className="text-lg font-extrabold">
                  Xem trước & In — {previewContract.registrations.full_name} ({previewContract.registrations.student_code})
                </h3>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={previewTemplateId}
                  onChange={(e) => setPreviewTemplateId(e.target.value)}
                  className="rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white border border-white/20 focus:outline-none"
                >
                  {templates.map((t) => (
                    <option key={t.id} value={t.id} className="text-[#111114]">
                      Mẫu: {t.name} ({t.file_type})
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() =>
                    openContractPrintWindow(
                      [getContractHtmlForPrint(previewContract, previewTemplateId)],
                      `Hop_Dong_${previewContract.contract_code}`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#c8102e] px-4 py-2 text-xs font-extrabold text-white hover:bg-[#a50d26]"
                >
                  <Printer className="h-4 w-4" /> In / Lưu PDF (A4)
                </button>

                {previewTemplateObjSelected?.file_type === "DOCX" && (
                  <a
                    href={`/api/admin/contracts/${previewContract.id}/export?template_id=${previewTemplateObjSelected.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-extrabold text-white hover:bg-blue-700"
                  >
                    <Download className="h-4 w-4" /> Tải Word (.docx)
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => setPreviewContract(null)}
                  className="rounded-xl bg-white/10 p-2 hover:bg-white/20"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto bg-stone-200 p-4 sm:p-8">
              <div
                className="mx-auto min-h-[297mm] max-w-[210mm] bg-white p-8 sm:p-12 shadow-lg"
                dangerouslySetInnerHTML={{
                  __html: getContractHtmlForPrint(previewContract, previewTemplateId),
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Preview Raw Template */}
      {previewTemplateObj && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <div className="animate-fade-up flex h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl">
            <div className="obsidian-mesh flex items-center justify-between px-6 py-4 text-white">
              <h3 className="text-lg font-extrabold">Xem trước mẫu: {previewTemplateObj.name}</h3>
              <button type="button" onClick={() => setPreviewTemplateObj(null)} className="rounded-xl bg-white/10 p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto bg-stone-200 p-6">
              <div
                className="mx-auto max-w-[210mm] bg-white p-10 shadow-lg"
                dangerouslySetInnerHTML={{ __html: previewTemplateObj.content_html }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit HTML Template */}
      {editTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
          <form
            onSubmit={handleSaveEditTemplate}
            className="animate-fade-up flex h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
          >
            <div className="obsidian-mesh flex items-center justify-between px-6 py-4 text-white">
              <h3 className="text-lg font-extrabold">Chỉnh sửa nội dung HTML mẫu</h3>
              <button type="button" onClick={() => setEditTemplate(null)} className="rounded-xl bg-white/10 p-1.5">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6 space-y-3.5">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <input required value={editTplName} onChange={(e) => setEditTplName(e.target.value)} className={inputClass} placeholder="Tên mẫu" />
                <input value={editTplDesc} onChange={(e) => setEditTplDesc(e.target.value)} className={inputClass} placeholder="Mô tả" />
              </div>
              <textarea
                rows={18}
                value={editTplHtml}
                onChange={(e) => setEditTplHtml(e.target.value)}
                className="w-full rounded-2xl border border-black/15 bg-[#f6f5f2] p-4 font-mono text-xs leading-relaxed focus:border-[#c8102e] focus:bg-white focus:outline-none"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-black/10 bg-[#f6f5f2] px-6 py-4">
              <button
                type="button"
                onClick={() => setEditTemplate(null)}
                className="rounded-2xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-bold text-stone-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 rounded-2xl bg-[#c8102e] px-5 py-2.5 text-sm font-extrabold text-white hover:bg-[#a50d26]"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                Lưu mẫu
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default function AdminContractsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center p-16 text-stone-500 font-semibold">
          <Loader2 className="mr-2 h-5 w-5 animate-spin text-[#c8102e]" /> Đang tải trang hợp đồng...
        </div>
      }
    >
      <AdminContractsInner />
    </Suspense>
  );
}
