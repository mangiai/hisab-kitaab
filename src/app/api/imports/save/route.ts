import { saveImportToDb } from "@/lib/db/save-import";
import { ensureDefaultAccount } from "@/lib/db/accounts";
import type { ImportPeriod } from "@/lib/constants";
import type { ParseApiResponse } from "@/lib/api-types";
import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const payload = body.payload as ParseApiResponse;
    const fileName = body.fileName as string;
    const importPeriod = (body.importPeriod as ImportPeriod) ?? "all_available";
    let bankAccountId = body.bankAccountId as string | undefined;

    if (!payload?.transactions?.length) {
      return NextResponse.json({ error: "No transactions to save" }, { status: 400 });
    }

    if (!bankAccountId) {
      const def = await ensureDefaultAccount(supabase, user.id);
      bankAccountId = def.id;
    }

    if (!bankAccountId) {
      return NextResponse.json({ error: "No bank account" }, { status: 400 });
    }

    const importId = await saveImportToDb(
      supabase,
      user.id,
      bankAccountId,
      fileName,
      importPeriod,
      payload,
    );

    return NextResponse.json({ ok: true, importId, bankAccountId });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Save failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
