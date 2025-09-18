import React, { useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Copy, Download, Rocket, ShieldCheck, Wallet, Play, CheckCircle2, FileJson, LineChart, QrCode, Upload, Bot, BadgeCheck } from "lucide-react";
import { QRCodeCanvas } from "qrcode.react";
import Papa from "papaparse";
import {
  LineChart as RLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Utility: mini sha-256 (browser crypto)
async function sha256(text) {
  const enc = new TextEncoder();
  const buf = await crypto.subtle.digest("SHA-256", enc.encode(text));
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function Section({ title, icon: Icon, children, actions }) {
  return (
    <Card className="rounded-2xl shadow-sm border border-gray-200">
      <CardHeader className="flex flex-row items-center justify-between">
        <div className="flex items-center gap-3">
          {Icon ? <Icon className="w-6 h-6" /> : null}
          <CardTitle className="text-xl">{title}</CardTitle>
        </div>
        <div className="flex gap-2">{actions}</div>
      </CardHeader>
      <CardContent className="space-y-4">{children}</CardContent>
    </Card>
  );
}

function Field({ id, label, children, hint }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-sm text-gray-700">{label}</Label>
      {children}
      {hint ? <p className="text-xs text-gray-500">{hint}</p> : null}
    </div>
  );
}

function useClipboard() {
  const [copied, setCopied] = useState(false);
  const copy = async (text) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };
  return { copied, copy };
}

function JSONViewer({ data }) {
  const json = useMemo(() => JSON.stringify(data, null, 2), [data]);
  const { copied, copy } = useClipboard();
  return (
    <div className="relative">
      <pre className="bg-gray-50 border rounded-xl p-4 overflow-auto text-sm max-h-80 whitespace-pre-wrap">{json}</pre>
      <Button variant="secondary" size="sm" className="absolute top-2 right-2" onClick={() => copy(json)}>
        <Copy className="w-4 h-4 mr-1" /> {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}

function CredentialMintLab() {
  const [name, setName] = useState("");
  const [program, setProgram] = useState("AI Pioneer Program");
  const [wallet, setWallet] = useState("");
  const [skills, setSkills] = useState("Prompt Engineering, AgentOps, Data Ethics");
  const [issuer, setIssuer] = useState("ZEN AI Co.");
  const [network, setNetwork] = useState("Polygon");
  const [cid, setCid] = useState("");
  const [preview, setPreview] = useState(null);

  const handleGenerate = async () => {
    const timestamp = new Date().toISOString();
    const subject = {
      name,
      wallet,
      skills: skills.split(",").map((s) => s.trim()).filter(Boolean),
      program,
    };

    const metadata = {
      "@context": [
        "https://www.w3.org/2018/credentials/v1",
        "https://w3id.org/blockcerts/v3"
      ],
      type: ["VerifiableCredential", "AIPioneerBadge"],
      issuer,
      issuanceDate: timestamp,
      credentialSubject: subject,
      evidence: [{ type: "ProjectBasedLearning", url: "https://zenai.world" }],
      network,
    };

    const signature = await sha256(JSON.stringify(metadata));
    const jsonld = { ...metadata, proof: { type: "Ed25519Signature2018", created: timestamp, proofPurpose: "assertionMethod", jws: signature.slice(0, 96) } };

    // pretend IPFS pin CID is first 46 chars of hash
    const fakeCid = "bafy" + signature.slice(0, 44);
    setCid(fakeCid);
    setPreview({ jsonld, signature, fakeCid });
  };

  const download = (obj, filename) => {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      <Section title="Credential Builder" icon={ShieldCheck} actions={<Button onClick={handleGenerate}><Rocket className="w-4 h-4 mr-2"/>Generate</Button>}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field id="name" label="Learner Name"><Input id="name" placeholder="Alex Leschik" value={name} onChange={(e)=>setName(e.target.value)}/></Field>
          <Field id="wallet" label="Wallet Address" hint="EVM address preferred"><Input id="wallet" placeholder="0x..." value={wallet} onChange={(e)=>setWallet(e.target.value)}/></Field>
          <Field id="program" label="Program"><Input id="program" value={program} onChange={(e)=>setProgram(e.target.value)}/></Field>
          <Field id="issuer" label="Issuer"><Input id="issuer" value={issuer} onChange={(e)=>setIssuer(e.target.value)}/></Field>
          <Field id="skills" label="Skills (comma-separated)"><Input id="skills" value={skills} onChange={(e)=>setSkills(e.target.value)}/></Field>
          <Field id="network" label="Blockchain Network"><Input id="network" value={network} onChange={(e)=>setNetwork(e.target.value)}/></Field>
        </div>
        <p className="text-sm text-gray-600">This creates a W3C Verifiable Credential payload with a pseudo-signature and a mock IPFS CID for demo. Swap the signer with your real DID or custody wallet in production.</p>
      </Section>

      <Section title="Mint Preview" icon={Wallet} actions={preview ? (
        <>
          <Button variant="secondary" onClick={()=>download(preview.jsonld, `zen-credential-${name||"learner"}.json`)}><Download className="w-4 h-4 mr-2"/>JSON</Button>
        </>
      ) : null}>
        {!preview ? (
          <div className="text-sm text-gray-500">Fill the form and hit Generate to see a credential preview, QR, and deterministic hash.</div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <QRCodeCanvas value={JSON.stringify(preview.jsonld)} size={140} includeMargin={true} />
              <div className="text-xs break-all">
                <div className="font-mono">CID: {preview.fakeCid}</div>
                <div className="font-mono">Sig: {preview.signature.slice(0, 32)}…</div>
              </div>
            </div>
            <JSONViewer data={preview.jsonld} />
          </div>
        )}
      </Section>
    </div>
  );
}

function AgentOpsPlayground() {
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState([]);
  const stages = [
    { id: 1, name: "Collect", desc: "Pull usage stats from ZEN Arena + social mentions" },
    { id: 2, name: "Analyze", desc: "Detect growth, churn risk, segment top learners" },
    { id: 3, name: "Compose", desc: "Draft weekly growth memo & tweet thread" },
    { id: 4, name: "Trigger", desc: "If KPI dips, mint incentive credential & send DM" },
  ];

  const run = async () => {
    setRunning(true); setLog([]);
    for (const s of stages) {
      setLog((l) => [...l, `▶ ${s.name}: ${s.desc}`]);
      // pretend work
      // eslint-disable-next-line no-await-in-loop
      await new Promise((r) => setTimeout(r, 600));
      setLog((l) => [...l, `✔ ${s.name} complete.`]);
    }
    setRunning(false);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
      <Section title="Pipeline" icon={Bot} actions={<Button onClick={run} disabled={running}><Play className="w-4 h-4 mr-2"/>{running?"Running":"Run"}</Button>}>
        <ul className="text-sm list-disc pl-5">
          {stages.map((s)=> (
            <li key={s.id}><span className="font-medium">{s.name}</span>: {s.desc}</li>
          ))}
        </ul>
        <p className="text-xs text-gray-500">Wire these to real tools in ChatGPT Developer Mode: web.run for fresh data, automations for schedules, and your ZEN endpoints for actions.</p>
      </Section>
      <Section title="Execution Log" icon={BadgeCheck}>
        <div className="bg-gray-50 rounded-xl border p-3 h-64 overflow-auto text-sm font-mono whitespace-pre-wrap">
          {log.length? log.join("\n"): "Ready."}
        </div>
      </Section>
      <Section title="Output Artifacts" icon={FileJson}>
        <div className="text-sm text-gray-600">On real run, attach:
          <ul className="list-disc pl-5 mt-2">
            <li>growth-memo-YYYY-MM-DD.md</li>
            <li>tweet-thread.txt</li>
            <li>incentive-credential.json (auto-minted)</li>
          </ul>
        </div>
      </Section>
    </div>
  );
}

function DataDashboard() {
  const [rows, setRows] = useState([]);
  const [headers, setHeaders] = useState([]);

  const onFile = (file) => {
    Papa.parse(file, {
      header: true,
      dynamicTyping: true,
      complete: (res) => {
        setRows(res.data.filter(Boolean));
        setHeaders(res.meta.fields || []);
      },
    });
  };

  // derive simple timeseries if possible: expects columns date, users
  const chartData = useMemo(() => {
    if (!rows.length) return [];
    const dateKey = headers.find((h) => h.toLowerCase().includes("date"));
    const valueKey = headers.find((h) => ["users","active","kpi","revenue"].includes(h.toLowerCase()));
    if (!dateKey || !valueKey) return [];
    return rows
      .filter((r) => r[dateKey] && r[valueKey] !== undefined)
      .map((r) => ({ date: String(r[dateKey]).slice(0, 10), value: Number(r[valueKey]) }))
      .sort((a, b) => (a.date > b.date ? 1 : -1));
  }, [rows, headers]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
      <Section title="Upload CSV" icon={Upload}>
        <div className="flex items-center gap-3">
          <input type="file" accept=".csv" onChange={(e)=> e.target.files && onFile(e.target.files[0])} />
          <p className="text-xs text-gray-500">Example headers: date, users — or date, revenue.</p>
        </div>
      </Section>
      <Section title="Preview Table">
        <div className="overflow-auto max-h-72 border rounded-xl">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50 sticky top-0">
              <tr>
                {headers.map((h) => (
                  <th key={h} className="text-left p-2 border-b">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.slice(0, 100).map((r, i) => (
                <tr key={i} className="odd:bg-white even:bg-gray-50">
                  {headers.map((h) => (
                    <td key={h} className="p-2 border-b">{String(r[h] ?? "")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
      <Section title="KPI Chart" icon={LineChart}>
        {chartData.length ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <RLineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="value" strokeWidth={2} dot={false} />
              </RLineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-gray-500">Drop a CSV with date + users (or revenue) to visualize.</p>
        )}
      </Section>
    </div>
  );
}

export default function App() {
  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      <motion.header initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl md:text-3xl font-semibold">ZEN DevMode Superdemo</h1>
          <p className="text-gray-600 text-sm">Build credentials, run multi-agent ops, and wire live dashboards — all inside ChatGPT Developer Mode.</p>
        </div>
        <Button>
          <Rocket className="w-4 h-4 mr-2"/> Launch
        </Button>
      </motion.header>

      <Tabs defaultValue="mint" className="space-y-4">
        <TabsList>
          <TabsTrigger value="mint">Credential Mint Lab</TabsTrigger>
          <TabsTrigger value="agentops">AgentOps Playground</TabsTrigger>
          <TabsTrigger value="dashboard">Data Dashboard</TabsTrigger>
        </TabsList>

        <TabsContent value="mint" className="space-y-4">
          <CredentialMintLab />
        </TabsContent>

        <TabsContent value="agentops" className="space-y-4">
          <AgentOpsPlayground />
        </TabsContent>

        <TabsContent value="dashboard" className="space-y-4">
          <DataDashboard />
        </TabsContent>
      </Tabs>

      <footer className="text-xs text-gray-500 pt-2">
        Demo wiring tips: Replace fake signer with your DID; call your minting API after signature; connect web.run fetchers to Arena analytics; add automations to schedule the pipeline weekly.
      </footer>
    </div>
  );
}
