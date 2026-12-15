import { db, auditLog, users, eq, desc } from "@/lib/db";
import { getScope } from "@/lib/session";
import { PageHead } from "@/components/page-head";

export const metadata = { title: "Audit log" };
export default async function Audit() {
  await getScope(["owner"]);
  const rows = await db.select({ a: auditLog, u: users.name }).from(auditLog).leftJoin(users, eq(users.id, auditLog.userId)).orderBy(desc(auditLog.id)).limit(200);
  return (
    <>
      <PageHead title="Audit log" sub="Who did what and when: sales, discounts, stock changes, payments, logins" />
      <div className="card overflow-x-auto">
        <table className="w-full"><thead><tr><th className="th">When</th><th className="th">Who</th><th className="th">Action</th><th className="th">Record</th><th className="th">Details</th></tr></thead>
          <tbody>{rows.map(({ a, u }) => <tr key={a.id}><td className="td whitespace-nowrap">{a.createdAt.toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" })}</td><td className="td">{u ?? "System"}</td><td className="td"><span className="pill-neutral">{a.action.replace(/_/g, " ")}</span></td><td className="td">{a.entity} <span className="font-mono text-xs text-mut">{a.entityId}</span></td><td className="td max-w-md truncate font-mono text-xs text-mut">{JSON.stringify(a.details)}</td></tr>)}
            {!rows.length && <tr><td colSpan={5} className="td py-8 text-center text-mut">Nothing logged yet</td></tr>}</tbody></table>
      </div>
    </>
  );
}
