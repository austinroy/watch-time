import { unzipSync, strFromU8 } from "fflate";
import { Form, Link, useActionData, useLoaderData, type ActionFunctionArgs, type LoaderFunctionArgs } from "react-router";
import { DashboardLayout } from "../components/DashboardLayout.js";
import { authenticatedApi } from "../lib/server-api.js";

export async function loader(args: LoaderFunctionArgs) {
  const api = await authenticatedApi(args);
  return { authenticated: Boolean(api), items: api ? (await api.imports.list()).items : [] };
}

export async function action(args: ActionFunctionArgs) {
  const api = await authenticatedApi(args);
  if (!api) throw new Response("Sign in required", { status: 401 });
  const form = await args.request.formData();
  const archive = form.get("archive");
  if (!(archive instanceof File) || archive.size === 0) return { error: "Choose a TV Time ZIP or JSON file." };
  if (archive.size > 100 * 1024 * 1024) return { error: "The compressed archive exceeds 100 MB." };
  try {
    const bytes = new Uint8Array(await archive.arrayBuffer());
    const files = archive.name.toLowerCase().endsWith(".zip") ? unzipSync(bytes) : { [archive.name]: bytes };
    const jsonFiles = Object.entries(files).filter(([name]) => name.toLowerCase().endsWith(".json"));
    if (jsonFiles.length === 0 || jsonFiles.length > 1000) return { error: "The archive must contain between 1 and 1000 JSON files." };
    const records = jsonFiles.flatMap(([, data]) => {
      const parsed = JSON.parse(strFromU8(data)) as unknown;
      if (Array.isArray(parsed)) return parsed;
      if (parsed && typeof parsed === "object") {
        const object = parsed as Record<string, unknown>;
        return Object.values(object).flatMap((value) => Array.isArray(value) ? value : []);
      }
      return [];
    });
    if (records.length === 0) return { error: "No TV Time records were found in the selected file." };
    return { result: await api.imports.create({ filename: archive.name, records }) };
  } catch {
    return { error: "The archive could not be read as a valid TV Time export." };
  }
}

export default function ImportPage() {
  const data = useLoaderData<typeof loader>(); const actionData = useActionData<typeof action>();
  return <DashboardLayout displayName="Imports" isAuthenticated={data.authenticated}>
    <section className="page-header"><h2>TV Time Import</h2><p>Upload a GDPR ZIP or JSON export. Records are staged for review before commit.</p></section>
    <Form method="post" encType="multipart/form-data" className="upload-panel">
      <span className="material-symbols-outlined">upload_file</span><input aria-label="TV Time archive" type="file" name="archive" accept=".zip,.json,application/zip,application/json" required/><button type="submit">Stage import</button>
    </Form>
    {actionData?.error ? <p className="form-error">{actionData.error}</p> : null}
    {actionData?.result ? <p className="success-message">Import staged. <Link to={`/imports/${actionData.result.id}/review`}>Review records</Link></p> : null}
    <section className="page-section"><h3>Previous imports</h3><div className="activity-list">{data.items.map(item=><Link className="activity-row" to={`/imports/${item.id}/review`} key={item.id}><span className="material-symbols-outlined">inventory_2</span><div><strong>{item.filename}</strong><p>{item.status} • {item.matchedRecords}/{item.totalRecords} matched</p></div></Link>)}</div></section>
  </DashboardLayout>;
}
